import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only needed for the local sandbox server runtime.
  // Vercel builds with the default output.
  ...(process.env.SANDBOX_STANDALONE === "true"
    ? { output: "standalone" as const }
    : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
