import type { Metadata } from "next";
import { Prompt } from "next/font/google";
import { IconSprite } from "@/components/icons";
import { SITE } from "@/lib/site";
import "./styles/tokens.css";
import "./styles/app.css";

// ฟอนต์เดียวทั้งไทยและอังกฤษ ตาม design.md
const prompt = Prompt({
  weight: ["400", "500", "600"],
  subsets: ["latin", "thai"],
  variable: "--font-prompt",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // "./" คือที่อยู่ของหน้านั้นเองบนโดเมนหลัก บอก Google ว่าเว็บที่เปิดผ่าน vercel.app คือเว็บเดียวกัน
  alternates: { canonical: "./" },
  title: { default: "HW LAB", template: "%s | HW LAB" },
  description: "ระบบสมาชิกและทักษะของ Hardware Laboratory, KMITL",
  // รูปที่ขึ้นเมื่อส่งลิงก์ในไลน์หรือโซเชียล ใช้รูปเดียวกับส่วนบนของหน้าแล็บ
  openGraph: {
    siteName: "HW LAB",
    images: [{ url: "/landing/hero-training-room.jpg" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="th"
      className={prompt.variable}
      data-scroll-behavior="smooth" // เปลี่ยนหน้าแล้วขึ้นบนสุดทันที เลื่อนนุ่มเฉพาะลิงก์ในหน้าเดียวกัน
    >
      <body className="app">
        <IconSprite />
        {children}
      </body>
    </html>
  );
}
