import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  ...(process.env.GITHUB_PAGES === "true" && { output: "export" as const, basePath: "/PATCHES" }),
};

export default nextConfig;
