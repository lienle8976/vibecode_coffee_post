import type { NextConfig } from "next";

// Địa chỉ backend mà /api/* được chuyển tiếp tới. next.config được đọc LÚC BUILD (và đóng gói vào bản standalone),
// nên trong Docker phải truyền bằng build arg BACKEND_URL (xem Dockerfile, docker-compose.yml).
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // không gửi "X-Powered-By: Next.js" (giống backend)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Trình duyệt chỉ gọi cùng nguồn (/api/...) → cookie phiên httpOnly hoạt động, không cần CORS
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
