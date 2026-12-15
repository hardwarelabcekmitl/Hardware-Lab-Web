import type { NextConfig } from "next";

// หัวข้อความปลอดภัยที่ส่งกับทุกหน้า
// frame-ancestors 'self' และ X-Frame-Options กันเว็บอื่นเอาหน้าเราไปซ้อนใน iframe แล้วหลอกให้กดปุ่ม (clickjacking)
// ไม่ได้ตั้ง Content-Security-Policy เต็มรูปแบบ เพราะ Next.js ใช้สคริปต์ในหน้า ต้องตั้งพร้อม nonce ถ้าจะทำ
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
