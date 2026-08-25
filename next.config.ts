import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module — keep it out of the client/edge bundle.
  serverExternalPackages: ["better-sqlite3"],

  // Audit every "use client" boundary before enabling anything here that
  // would let non-serializable data cross it (per the optimization doc's
  // <150KB initial JS budget for the Guided route).
  reactStrictMode: true,
};

export default nextConfig;
