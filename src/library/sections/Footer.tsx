import type { SectionConfig, YextComponentConfig } from "@yext/visual-editor";
import { useStorefrontSection } from "../shared/sectionSupport/useStorefrontSection";

// Before running `npm run dev`, add the storefront credentials to `.env.local`
// at the repo root as YEXT_PUBLIC_LES_SCHWAB_STAGING_USERNAME and YEXT_PUBLIC_LES_SCHWAB_STAGING_PASSWORD.
const StorefrontFooter = () => {
  const wrapper = useStorefrontSection("footer");
  return <div id="footer-wrapper" ref={wrapper} />;
};

export const Footer: YextComponentConfig = {
  fields: {},
  defaultProps: {},
  render: StorefrontFooter,
};

export const config: SectionConfig = {
  id: "Footer",
  displayName: "Les Schwab Footer",
  description: "Displays the footer from the Les Schwab storefront.",
  pageSetTypes: ["ENTITY", "DIRECTORY", "LOCATOR"],
  category: "Other",
};
