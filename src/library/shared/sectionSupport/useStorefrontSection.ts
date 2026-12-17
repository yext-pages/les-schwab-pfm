import { useEffect, useRef } from "react";

const storefrontUrl = "https://staging.lesschwab.com/yext.html";
const splitComment = "YEXT SPLIT HERE";

type StorefrontMarkup = {
  head: Element[];
  header: DocumentFragment;
  footer: DocumentFragment;
};

const storefrontRequests = new WeakMap<Document, Promise<StorefrontMarkup>>();
const storefrontHead = new WeakMap<Document, Promise<void>>();

function parseStorefront(html: string): StorefrontMarkup {
  const storefront = new DOMParser().parseFromString(html, "text/html");
  const comments = storefront.createTreeWalker(
    storefront.body,
    NodeFilter.SHOW_COMMENT
  );
  let split = comments.nextNode();
  while (split && split.textContent?.trim() !== splitComment) {
    split = comments.nextNode();
  }
  if (!split) {
    throw new Error(
      "The Les Schwab storefront HTML is missing its split marker."
    );
  }

  // The storefront is rendered on another origin, so its URLs need their original base.
  for (const element of storefront.querySelectorAll("*")) {
    for (const { name, value } of Array.from(element.attributes)) {
      const isUrl = ["href", "src", "action", "poster"].includes(name);
      const isDataUrl = name.startsWith("data-") && value.startsWith("/");
      if ((isUrl || isDataUrl) && value && !value.startsWith("#")) {
        element.setAttribute(name, new URL(value, storefrontUrl).href);
      }
    }
  }

  const range = storefront.createRange();
  range.selectNodeContents(storefront.body);
  range.setEndBefore(split);
  const header = range.cloneContents();
  range.selectNodeContents(storefront.body);
  range.setStartAfter(split);
  return {
    head: Array.from(storefront.head.querySelectorAll("link, style, script")),
    header,
    footer: range.cloneContents(),
  };
}

function loadStorefront(document: Document): Promise<StorefrontMarkup> {
  const existingRequest = storefrontRequests.get(document);
  if (existingRequest) {
    return existingRequest;
  }

  const hostname = document.location?.hostname || window.location.hostname;
  const url = hostname.includes(".pagescdn.com")
    ? storefrontUrl
    : "/__les-schwab-storefront";
  const request = fetch(url, { credentials: "omit" })
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          `Les Schwab storefront request failed (${response.status}).`
        );
      }
      return response.text();
    })
    .then(parseStorefront)
    .catch((error) => {
      storefrontRequests.delete(document);
      throw error;
    });

  storefrontRequests.set(document, request);
  return request;
}

async function activateScripts(scripts: Iterable<HTMLScriptElement>) {
  for (const original of scripts) {
    if (
      !original.isConnected ||
      !["", "text/javascript", "application/javascript", "module"].includes(
        original.type
      )
    ) {
      continue;
    }

    // Scripts imported from the parsed HTML are inert until recreated.
    const script = original.ownerDocument.createElement("script");
    for (const { name, value } of original.attributes) {
      script.setAttribute(name, value);
    }
    script.text = original.text;
    const waitForScript =
      (script.hasAttribute("src") || script.type === "module") &&
      !script.hasAttribute("async");
    if (waitForScript) {
      script.async = false;
    }
    const loaded = waitForScript
      ? new Promise<void>((resolve) => {
          script.addEventListener("load", () => resolve(), { once: true });
          script.addEventListener("error", () => resolve(), { once: true });
        })
      : undefined;
    original.replaceWith(script);
    if (loaded) {
      await loaded;
    }
  }
}

function installHead(document: Document, head: Element[]): Promise<void> {
  const installed = storefrontHead.get(document);
  if (installed) {
    return installed;
  }

  const nodes = head.map((node) => document.importNode(node, true));
  document.head.append(...nodes);
  const scripts = nodes.filter(
    (node): node is HTMLScriptElement => node.tagName === "SCRIPT"
  );
  const ready = activateScripts(scripts);
  storefrontHead.set(document, ready);
  return ready;
}

export function useStorefrontSection(section: "header" | "footer") {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return;
    }

    const document = wrapper.ownerDocument;
    let mounted = true;
    void loadStorefront(document)
      .then(async (markup) => {
        if (!mounted) {
          return;
        }
        wrapper.replaceChildren(document.importNode(markup[section], true));
        await installHead(document, markup.head);
        if (mounted) {
          await activateScripts(wrapper.querySelectorAll("script"));
        }
      })
      .catch((error) => {
        if (mounted) {
          console.error(
            "Could not load the Les Schwab storefront section.",
            error
          );
        }
      });

    return () => {
      mounted = false;
      wrapper.replaceChildren();
    };
  }, [section]);

  return wrapperRef;
}
