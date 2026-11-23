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

export const metadata: Metadata = {
  title: { default: "HW LAB", template: "%s | HW LAB" },
  description: "ระบบสมาชิกและทักษะของ Hardware Laboratory, KMITL",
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
