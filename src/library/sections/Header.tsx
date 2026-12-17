import type { SectionConfig, YextComponentConfig } from "@yext/visual-editor";
import { useStorefrontSection } from "../shared/sectionSupport/useStorefrontSection";

// Before running `npm run dev`, add the storefront credentials to `.env.local`
// at the repo root as YEXT_PUBLIC_LES_SCHWAB_STAGING_USERNAME and YEXT_PUBLIC_LES_SCHWAB_STAGING_PASSWORD.
const StorefrontHeader = () => {
  const wrapper = useStorefrontSection("header");
  return <div id="header-wrapper" ref={wrapper} />;
};

export const Header: YextComponentConfig = {
  fields: {},
  defaultProps: {},
  render: StorefrontHeader,
};

export const config: SectionConfig = {
  id: "Header",
  displayName: "Les Schwab Header",
  description: "Displays the header from the Les Schwab storefront.",
  pageSetTypes: ["ENTITY", "DIRECTORY", "LOCATOR"],
  category: "Other",
};
