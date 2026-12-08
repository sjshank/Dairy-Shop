// Mirrors the LPS web config: static export, `*.page.tsx` page files and trailing slashes.
/** @type {import("next").NextConfig} */
module.exports = {
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  pageExtensions: ["page.tsx"],
};
