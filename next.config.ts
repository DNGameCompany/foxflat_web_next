import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // 21.12.2026: дві київські статті об'єднано в одну (F22); стара не була в індексі
      {
        source: "/blog/orenda-kvartyr-u-kyievi-2026",
        destination: "/blog/orenda-kvartyry-u-kyievi-oglyad-raioniv-2026",
        statusCode: 301,
      },
    ];
  },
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
