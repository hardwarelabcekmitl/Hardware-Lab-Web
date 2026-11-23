"use client";

// โครงรอบทุกหน้าหลังล็อกอิน: โลโก้ แท็บ รูปโปรไฟล์ และแถบไอคอน
// แท็บแรกคือหมวดที่อยู่ ถ้าเปิดโปรไฟล์หรือสายอยู่จะมีแท็บที่สองพร้อมปุ่มปิด
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { initial, memberById, trackById } from "@/lib/derive";
import { NAV } from "@/lib/nav";
import { Icon } from "./icons";
import { useRoster } from "./roster";
import { tabStore, type OpenTab } from "./tabs-store";

// user = สมาชิกที่ล็อกอินอยู่ ส่งมาจาก app/(app)/layout.tsx  profileHref คือหน้าโปรไฟล์ของคนนั้น (ถ้ามี)
//
// แท็บ: แท็บแรกคือหมวดที่อยู่ ต่อด้วยแท็บของโปรไฟล์และหน้าสายที่เปิดค้างไว้ (components/tabs-store.ts)
// กดแท็บหมวดเพื่อกลับไปรายการ แท็บที่เปิดไว้ไม่หาย ปิดได้ทีละแท็บด้วยกากบาท
export function Shell({
  children,
  user,
}: {
  children: ReactNode;
  user: { nick: string; profileHref: string | null };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { members } = useRoster();
  const openTabs = useSyncExternalStore(
    tabStore.subscribe,
    tabStore.get,
    tabStore.getServer,
  );

  const seg = pathname.split("/").filter(Boolean);
  const active = NAV.find((n) => n.href === `/${seg[0]}`) ?? NAV[0];
  const record = seg[1]
    ? seg[0] === "members"
      ? memberById(members, seg[1])?.nick
      : seg[0] === "tracks"
        ? trackById(seg[1])?.name
        : undefined
    : undefined;
  const here = record ? `/${seg[0]}/${seg[1]}` : null;

  // เปิดหน้าโปรไฟล์หรือหน้าสาย = เพิ่มแท็บของหน้านั้น
  useEffect(() => {
    if (here && record)
      tabStore.open({ href: here, label: record, section: active.href });
  }, [here, record, active.href]);

  // หน้าที่เปิดอยู่ต้องมีแท็บเสมอ แม้ก่อนที่ store จะตามทัน
  const tabs =
    here && record && !openTabs.some((t) => t.href === here)
      ? [...openTabs, { href: here, label: record, section: active.href }]
      : openTabs;
  const closeTab = (tab: OpenTab) => {
    tabStore.close(tab.href);
    if (tab.href === here) router.push(tab.section);
  };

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
          <Link
            className={here ? "tab" : "tab is-active"}
            href={active.href}
            aria-current={here ? undefined : "page"}
          >
            <Icon name={active.icon} className="icon--sm" />
            {active.label}
          </Link>
          {tabs.map((t) => {
            const current = t.href === here;
            return (
              <span
                key={t.href}
                className={
                  current ? "tab tab--record is-active" : "tab tab--record"
                }
              >
                {current ? (
                  <span aria-current="page">{t.label}</span>
                ) : (
                  <Link className="tab__link" href={t.href}>
                    {t.label}
                  </Link>
                )}
                <button
                  type="button"
                  className="tab__close"
                  onClick={() => closeTab(t)}
                  aria-label={`ปิดแท็บ ${t.label}`}
                >
                  <Icon name="x" className="icon--sm" />
                </button>
              </span>
            );
          })}
        </nav>
        <div className="top__end">
          {user.profileHref ? (
            <Link
              className="me"
              href={user.profileHref}
              aria-label={`โปรไฟล์ของฉัน: ${user.nick}`}
            >
              <span className="avatar" aria-hidden="true">
                {initial(user.nick)}
              </span>
            </Link>
          ) : (
            <span
              className="me"
              role="img"
              aria-label={`ล็อกอินอยู่: ${user.nick}`}
            >
              <span className="avatar" aria-hidden="true">
                {initial(user.nick)}
              </span>
            </span>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="ibtn"
              aria-label="ออกจากระบบ"
              title="ออกจากระบบ"
            >
              <Icon name="logout" />
            </button>
          </form>
        </div>
      </header>

      <div className="page">
        <nav className="rail" aria-label="เมนูหลัก">
          <ul className="rail__list">
            {NAV.flatMap((n) => [
              n.sep ? (
                <li
                  key={`${n.id}-sep`}
                  className="rail__sep rail__wide"
                  role="separator"
                />
              ) : null,
              <li key={n.id} className={n.wide ? "rail__wide" : undefined}>
                <Link
                  className={
                    n.id === active.id ? "rail__item is-active" : "rail__item"
                  }
                  href={n.href}
                  aria-current={n.id === active.id ? "page" : undefined}
                >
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
