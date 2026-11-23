import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { pubNav } from "@/lib/landing";
import { getPublicData } from "@/lib/public-data";
import "@/app/styles/landing.css";

// โครงของหน้าสาธารณะทุกหน้า (หน้าแล็บ หน้ารายละเอียดกิจกรรม หน้าโปรไฟล์) พื้นเข้ม แถบบน และท้ายหน้า
// หน้าหลังล็อกอินใช้ components/shell.tsx ซึ่งเป็นพื้นสว่าง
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
    <div className="pub" data-source={source}>
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <header className="pub-wrap pub-top">
        <Link className="brand" href="/" aria-label="HW LAB หน้าแรก">
          <Image src="/hwlab-logo.png" alt="" width={38} height={38} priority />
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
            <Link href="/privacy">ความเป็นส่วนตัว</Link>
            <Link href="/login">เข้าสู่ระบบ</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
