"use client";

// โครงรอบทุกหน้าหลังล็อกอิน: โลโก้ แท็บ ค้นหา รูปโปรไฟล์ แถบไอคอนของหมวด และแถบหน้าย่อยของหมวดนั้น
// แท็บแรกคือหน้าที่อยู่ ถ้าเปิดโปรไฟล์หรือสายอยู่จะมีแท็บเพิ่มพร้อมปุ่มปิด
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { memberById, trackById } from "@/lib/derive";
import { locate, visibleNav } from "@/lib/nav";
import { MockupExit } from "@/app/(app)/mockup/mockup-client";
import { Bell } from "./bell";
import { Icon } from "./icons";
import { Search } from "./search";
import { Avatar } from "./ui";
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
  user: {
    nick: string;
    profileHref: string | null;
    image?: string;
    perms: string[]; // เมนูที่ต้องมีสิทธิ์ (lib/nav.ts) แสดงเฉพาะคนที่มีสิทธิ์นั้น
    // ข้อมูลสมมติเปิดอยู่ (lib/sample-mode.ts): dev = ในเครื่อง, mockup = สมาชิกเปิดที่หน้า /mockup
    sample?: "dev" | "mockup";
  };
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
  // item = หมวดในแถบไอคอน, page = หน้าย่อยของหมวดนั้น (ถ้ามี)
  const { item, page } = locate(pathname);
  const active = {
    href: page?.href ?? item.href,
    label: page?.label ?? item.label,
    icon: item.icon,
  };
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
        <nav
          // แท็บเดียวที่ชื่อซ้ำกับแถบหน้าย่อยหรือหัวข้อของหน้า ไม่ต้องกินหนึ่งแถวบนมือถือ (หน้าลึกของจัดการแล็บยังแสดง เพราะเป็นทางกลับ)
          className={
            !tabs.length && (item.pages || pathname === active.href)
              ? "tabs tabs--solo"
              : "tabs"
          }
          aria-label="แท็บที่เปิดอยู่"
        >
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
          <Search perms={user.perms} />
          <Link
            className={item.id === "features" ? "ibtn is-active" : "ibtn"}
            href="/features"
            aria-label="ฟีเจอร์ของเว็บ และแจ้งปัญหา"
            title="ฟีเจอร์ของเว็บ และแจ้งปัญหา"
            aria-current={item.id === "features" ? "page" : undefined}
          >
            <Icon name="list" />
          </Link>
          <Bell />
          {user.profileHref ? (
            <Link
              className="me"
              href={user.profileHref}
              aria-label={`โปรไฟล์ของฉัน: ${user.nick}`}
            >
              <Avatar member={user} />
            </Link>
          ) : (
            <span
              className="me"
              role="img"
              aria-label={`เข้าสู่ระบบในชื่อ ${user.nick}`}
            >
              <Avatar member={user} />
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

      {user.sample ? (
        <p className="sample-bar" role="status">
          <span>
            {user.sample === "mockup" ? "กำลังเปิด Mockup" : "โหมดตัวอย่างในเครื่อง"}{" "}
            ข้อมูลในหน้านี้เป็นข้อมูลสมมติ และบันทึกไม่ได้
          </span>
          {user.sample === "mockup" ? (
            <MockupExit />
          ) : (
            <Link href="/mockup">เปลี่ยนมุมที่ดู</Link>
          )}
        </p>
      ) : null}

      <div className="page">
        <nav className="rail" aria-label="เมนูหลัก">
          <ul className="rail__list">
            {visibleNav(user.perms)
              .filter((n) => !n.top)
              .map((n) => (
                <li
                  key={n.id}
                  className={
                    n.wide
                      ? n.sep
                        ? "rail__wide rail__wide--sep"
                        : "rail__wide"
                      : undefined
                  }
                >
                  <Link
                    className={
                      n.id === item.id ? "rail__item is-active" : "rail__item"
                    }
                    href={n.href}
                    aria-current={
                      n.id === item.id
                        ? item.pages
                          ? "true"
                          : "page"
                        : undefined
                    }
                  >
                    <Icon name={n.icon} />
                    <span className="rail__label">{n.label}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
        <main id="main" className="board">
          {item.pages ? (
            <nav className="subnav" aria-label={`หน้าในหมวด${item.label}`}>
              {item.pages.map((p) => (
                <Link
                  key={p.id}
                  className={
                    p.id === page?.id ? "subnav__link is-on" : "subnav__link"
                  }
                  href={p.href}
                  aria-current={p.id === page?.id ? "page" : undefined}
                  // บนจอแคบแถบนี้เลื่อนแนวนอน เลื่อนให้เห็นหน้าที่เปิดอยู่ (เลื่อนเฉพาะแถบ ไม่เลื่อนทั้งหน้า)
                  ref={
                    p.id === page?.id
                      ? (el) => {
                          const bar = el?.parentElement;
                          if (!el || !bar) return;
                          const over =
                            el.getBoundingClientRect().right -
                            bar.getBoundingClientRect().right;
                          if (over > 0) bar.scrollLeft += over + 8;
                        }
                      : undefined
                  }
                >
                  {p.label}
                </Link>
              ))}
            </nav>
          ) : null}
          {children}
        </main>
      </div>
    </>
  );
}
