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
  // หน้าโปรไฟล์สาธารณะย้ายจาก /people/<slug> เป็น /profile/<slug> (15 ธ.ค. 2569) ลิงก์เก่าที่แชร์ไปแล้วยังเปิดได้
  async redirects() {
    return [
      {
        source: "/people/:slug",
        destination: "/profile/:slug",
        permanent: true,
      },
      // หน้าจัดการแล็บย้ายจาก /admin เป็น /manage (16 ธ.ค. 2569) ลิงก์เก่า เช่นลิงก์ไฟล์ในไฟล์ Excel ที่ส่งออกไปแล้ว ยังเปิดได้
      // permanent: false เพื่อไม่ให้เบราว์เซอร์จำไว้ถาวร เผื่อเปลี่ยนใจ
      { source: "/admin", destination: "/manage", permanent: false },
      { source: "/admin/:path*", destination: "/manage/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
