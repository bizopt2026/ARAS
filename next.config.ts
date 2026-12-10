import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 업로드 파일·SQLite DB 변경이 개발 서버의 HMR을 일으키지 않게 한다.
  webpack(config, { dev }) {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/uploads/**", "**/prisma/*.db*", "**/test-results/**", "**/tests/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
