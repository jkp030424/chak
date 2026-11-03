import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components를 켜면 세션 쿠키를 읽는 화면마다 Suspense 경계가 필요해진다.
  // 범위를 작게 유지하려고 끈다.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
