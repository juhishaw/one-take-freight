import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
  headers: async () => [
    // Clip URLs carry a version stamp (clips.version.json), so new clips are never hidden by this cache.
    { source: "/clips/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
  ],
};

export default config;
