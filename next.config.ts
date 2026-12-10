import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // StudyOS renders user data in the browser (Supabase client + RLS, or local mode), so the
  // server-side Cache Components / instant-navigation validation does not apply here.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
