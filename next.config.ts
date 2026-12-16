import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // หน้าโปรไฟล์สาธารณะย้ายจาก /people/<slug> เป็น /profile/<slug> (15 ธ.ค. 2569) ลิงก์เก่าที่แชร์ไปแล้วยังเปิดได้
  async redirects() {
    return [
      {
        source: "/people/:slug",
        destination: "/profile/:slug",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
