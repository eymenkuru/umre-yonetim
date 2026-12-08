 import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.67.160'],
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;