"use client";

// โครงรอบทุกหน้าหลังล็อกอิน: โลโก้ แท็บ รูปโปรไฟล์ และแถบไอคอน
// แท็บแรกคือหมวดที่อยู่ ถ้าเปิดโปรไฟล์หรือสายอยู่จะมีแท็บที่สองพร้อมปุ่มปิด
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { me, memberById, trackById } from "@/lib/derive";
import { NAV } from "@/lib/nav";
import { Icon } from "./icons";
import { Avatar } from "./ui";

export function Shell({ children }: { children: ReactNode }) {
  const seg = usePathname().split("/").filter(Boolean);
  const active = NAV.find((n) => n.href === `/${seg[0]}`) ?? NAV[0];
  const record = seg[1] ? (seg[0] === "members" ? memberById(seg[1])?.nick : seg[0] === "tracks" ? trackById(seg[1])?.name : undefined) : undefined;
  const user = me();

  return (
    <>
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>

      <header className="top">
        <Link className="brand" href="/home" aria-label="HW LAB หน้าแรก">
          <Image src="/hwlab-logo.png" alt="" width={38} height={38} priority />
        </Link>
        <nav className="tabs" aria-label="แท็บที่เปิดอยู่">
          <Link className={record ? "tab" : "tab is-active"} href={active.href} aria-current={record ? undefined : "page"}>
            <Icon name={active.icon} className="icon--sm" />
            {active.label}
          </Link>
          {record && (
            <span className="tab is-active">
              <span aria-current="page">{record}</span>
              <Link className="tab__close" href={active.href} aria-label={`ปิดแท็บนี้ กลับไป${active.label}`}>
                <Icon name="x" className="icon--sm" />
              </Link>
            </span>
          )}
        </nav>
        <div className="top__end">
          <span className="tag">ข้อมูลตัวอย่าง</span>
          <Link className="me" href={`/members/${user.id}`} aria-label={`โปรไฟล์ของฉัน: ${user.nick}`}>
            <Avatar member={user} />
          </Link>
        </div>
      </header>

      <div className="page">
        <nav className="rail" aria-label="เมนูหลัก">
          <ul className="rail__list">
            {NAV.flatMap((n) => [
              n.sep ? <li key={`${n.id}-sep`} className="rail__sep rail__wide" role="separator" /> : null,
              <li key={n.id} className={n.wide ? "rail__wide" : undefined}>
                <Link className={n.id === active.id ? "rail__item is-active" : "rail__item"} href={n.href} aria-current={n.id === active.id ? "page" : undefined}>
                  <Icon name={n.icon} />
                  <span className="rail__label">{n.label}</span>
                </Link>
              </li>,
            ])}
          </ul>
        </nav>
        <main id="main" className="board">
          {children}
        </main>
      </div>
    </>
  );
}
