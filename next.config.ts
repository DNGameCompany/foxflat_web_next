import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // tsconfig: moduleResolution "nodenext" вимагає розширення в динамічних import("./x.js"),
  // тож webpack шукає за таким шляхом спершу .ts/.tsx (src/lib/contract/download.ts)
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
