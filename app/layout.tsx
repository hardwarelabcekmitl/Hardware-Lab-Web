import type { Metadata } from "next";
import { Prompt } from "next/font/google";
import { IconSprite } from "@/components/icons";
import "./styles/tokens.css";
import "./styles/app.css";

// ฟอนต์เดียวทั้งไทยและอังกฤษ ตาม design.md
const prompt = Prompt({
  weight: ["400", "500", "600"],
  subsets: ["latin", "thai"],
  variable: "--font-prompt",
  display: "swap",
});

// ที่อยู่ของเว็บสำหรับลิงก์เต็มในหัวหน้า (รูปตัวอย่างตอนแชร์ลิงก์) Vercel ใส่ค่าโดเมนจริงให้เอง ในเครื่องใช้ localhost
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3220";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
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
    <html lang="th" className={prompt.variable}>
      <body className="app">
        <IconSprite />
        {children}
      </body>
    </html>
  );
}
