import { Anuphan, Anybody, Archivo, Kanit } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { pubNav } from "@/lib/landing";
import { getPublicData } from "@/lib/public-data";
import "@/app/styles/landing.css";

// ฟอนต์ของหน้าสาธารณะ หัวข้อ: Anybody (อังกฤษ) คู่ Kanit (ไทย) เนื้อความ: Archivo คู่ Anuphan
// ปิดฟอนต์สำรองของตัวอังกฤษ ไม่งั้นตัวไทยอาจไปใช้ฟอนต์สำรองก่อนถึงฟอนต์ไทย
const anybody = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-anybody",
  adjustFontFallback: false,
});
const kanit = Kanit({
  weight: "900",
  subsets: ["thai"],
  variable: "--font-kanit",
});
const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  adjustFontFallback: false,
});
const anuphan = Anuphan({ subsets: ["thai"], variable: "--font-anuphan" });
const fonts = [anybody, kanit, archivo, anuphan].map((f) => f.variable).join(" ");

// โครงของหน้าสาธารณะทุกหน้า (หน้าแล็บ หน้ารายละเอียดกิจกรรม หน้าโปรไฟล์) แถบบน และท้ายหน้า
// หน้าหลังล็อกอินใช้ components/shell.tsx
// source บอกว่าหน้านี้อ่านกิจกรรมและสมาชิกจากฐานข้อมูล ("db") หรือจากไฟล์ ("file") ไว้ตรวจตอนพัฒนา
export async function PubShell({
  children,
  source,
}: {
  children: ReactNode;
  source?: "db" | "file";
}) {
  const data = await getPublicData();
  const nav = pubNav({
    works: data.works.length,
    awards: data.awards.length,
    people: data.people.length,
  });
  return (
    <div className={`pub ${fonts}`} data-source={source}>
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <header className="pub-wrap pub-top">
        <Link className="brand" href="/" aria-label="HW LAB หน้าแรก">
          <Image src="/hwlab-logo.png" alt="" width={48} height={48} priority />
        </Link>
        <nav className="pub-nav" aria-label="ส่วนของหน้า">
          {nav.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link className="btn" href="/login">
          <Icon name="user" />
          เข้าสู่ระบบ
        </Link>
      </header>

      <main id="main">{children}</main>

      <footer className="pub-wrap pub-foot">
        <div className="pub-foot__in">
          <p>Hardware Laboratory, KMITL</p>
          <nav aria-label="ลิงก์ท้ายหน้า">
            {nav.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
            <Link href="/login">เข้าสู่ระบบ</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
