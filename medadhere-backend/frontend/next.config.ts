import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    turbopack: {
      root: ".",
    },
  } as any, // Cast as any because some Next versions might have typescript definition issues for newer experimental fields
};

export default nextConfig;
