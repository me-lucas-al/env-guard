import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@env-guard/crypto", "@env-guard/db"],
  serverExternalPackages: ["argon2", "pg"]
};

export default nextConfig;
