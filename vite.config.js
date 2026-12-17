import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import yextSSG from "@yext/pages/vite-plugin";
import { yextVisualEditorPlugin } from "@yext/visual-editor/plugin";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { join } from "node:path";

const isVitest = Boolean(process.env.VITEST);
const stagingEnv = loadEnv("development", process.cwd(), "LES_SCHWAB_STAGING_");
const stagingUsername = stagingEnv.YEXT_PUBLIC_LES_SCHWAB_STAGING_USERNAME;
const stagingPassword = stagingEnv.YEXT_PUBLIC_LES_SCHWAB_STAGING_PASSWORD;
/** Used to load the combined translations in tests */
const sectionLibraryI18nModule = "virtual:section-library-i18n";

/**
 * A custom plugin to stub out CSS/SCSS imports during Vitest runs,
 * except for componentTests.css and style.css. This ensures that
 * the css applied during tests is the same css applied the page templates.
 */
const cssStubPlugin = {
  name: "css-stub",
  enforce: "pre",
  resolveId(id) {
    if (
      (id.endsWith(".css") || id.endsWith(".scss")) &&
      !id.endsWith("componentTests.css") &&
      !id.endsWith("style.css")
    ) {
      return id;
    }
  },
  load(id) {
    if (
      (id.endsWith(".css") || id.endsWith(".scss")) &&
      !id.endsWith("componentTests.css") &&
      !id.endsWith("style.css")
    ) {
      return "export default {}";
    }
  },
};

export default defineConfig({
  server: {
    proxy: {
      "^/__les-schwab-storefront$": {
        target: "https://staging.lesschwab.com",
        changeOrigin: true,
        rewrite: () => "/yext.html",
        auth:
          stagingUsername && stagingPassword
            ? `${stagingUsername}:${stagingPassword}`
            : undefined,
      },
    },
  },
  define: {
    __VISUAL_EDITOR_TEST__: JSON.stringify(isVitest),
  },
  plugins: [
    react(),
    ...(isVitest ? [cssStubPlugin] : []),
    yextVisualEditorPlugin({
      localEditor: {
        enabled: true,
        layoutGenerationEnabled: true,
        generationModel: "gpt-6-luna",
        generationPromptsPath: join(
          homedir(),
          "alpha/gocode/src/yext/publish/yextsites/storm/js/visualeditor/generationPrompts.ts"
        ),
      },
    }),
    yextSSG(),
  ],
  resolve: {
    alias: {
      [sectionLibraryI18nModule]: fileURLToPath(
        new URL("./src/library/.generated/i18n.ts", import.meta.url)
      ),
    },
  },
  optimizeDeps: {
    esbuildOptions: {
      target: "es2022",
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    env: {
      COMPONENT_TESTS_VISUAL_EDITOR_APP_API_KEY:
        process.env.COMPONENT_TESTS_VISUAL_EDITOR_APP_API_KEY,
      COMPONENT_TESTS_MAPBOX_API_KEY: "dummy",
      COMPONENT_TESTS_SEARCH_API_KEY:
        process.env.COMPONENT_TESTS_SEARCH_API_KEY,
      COMPONENT_TESTS_MAPBOX_STATIC_MAP_KEY:
        process.env.COMPONENT_TESTS_MAPBOX_STATIC_MAP_KEY,
    },
    css: true,
    browser: {
      enabled: true,
      instances: [{ browser: "chromium" }],
      provider: "playwright",
      headless: true,
      screenshotFailures: false,
      commands: {
        async compareScreenshot(...args) {
          const { compareScreenshot } =
            await import("./src/testing/compareScreenshot.ts");
          return compareScreenshot(...args);
        },
      },
    },
  },
});
