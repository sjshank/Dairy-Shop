// Mirrors the LPS web config: static export, `*.page.tsx` page files and trailing slashes.
/** @type {import("next").NextConfig} */
module.exports = {
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  pageExtensions: ["page.tsx"],
  // Set the base path for the application, allowing it to be served from a subdirectory if specified in the environment variable NEXT_PUBLIC_BASE_PATH.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};
