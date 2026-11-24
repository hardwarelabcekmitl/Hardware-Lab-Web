"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getBell } from "@/app/(app)/bell-actions";
import { Icon } from "@/components/icons";
import type { InboxItem } from "@/lib/inbox";

// กระดิ่งแจ้งเตือนบนแถบบน แสดงรายการของฉันและประกาศใหม่ ตัวเลขคือรายการที่ยังไม่เคยเปิดดูในเครื่องนี้
// ไม่มีการส่งออกนอกเว็บ จึงเห็นเมื่อเปิดเว็บเท่านั้น (Pentor เลือกทางนี้ก่อน 25 พ.ย. 2569)
// รายการที่ "เห็นแล้ว" จำไว้ใน localStorage ของเบราว์เซอร์ เปลี่ยนเครื่องจะนับใหม่
const SEEN_KEY = "hwlab-bell-seen";
const REFRESH_MS = 60_000;

const readSeen = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export function Bell() {
  const pathname = usePathname();
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(0);

  const load = useCallback(() => {
    if (Date.now() - last.current < REFRESH_MS) return;
    last.current = Date.now();
    getBell()
      .then((list) => {
        // อ่านรายการที่เห็นแล้วพร้อมกัน เพื่อให้ตัวเลขถูกตั้งแต่ครั้งแรกที่แสดง
        setSeen(readSeen());
        setItems(list);
      })
      .catch(() => setItems((x) => x ?? []));
  }, []);

  // โหลดตอนเปิดเว็บ และโหลดใหม่เมื่อเปลี่ยนหน้า ถ้าเกินหนึ่งนาทีจากครั้งก่อน
  useEffect(() => {
    load();
  }, [pathname, load]);

  // ปิดเมื่อคลิกนอกกล่อง หรือกด Esc
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const unread = (items ?? []).filter((i) => !seen.includes(i.key));
  const toggle = () => {
    if (open) return setOpen(false);
    // เปิดแล้วถือว่าเห็นทุกรายการ แต่ยังคงจุดบอกรายการใหม่ไว้จนกว่าจะปิด
    setFresh(new Set(unread.map((i) => i.key)));
    const next = [
      ...new Set([...(items ?? []).map((i) => i.key), ...seen]),
    ].slice(0, 300);
    setSeen(next);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      // เบราว์เซอร์ที่ปิดการเก็บข้อมูล: ตัวเลขจะกลับมาเมื่อโหลดหน้าใหม่
    }
    setOpen(true);
  };

  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="ibtn bell__btn"
        aria-label={
          unread.length
            ? `การแจ้งเตือน มีรายการใหม่ ${unread.length} รายการ`
            : "การแจ้งเตือน"
        }
        aria-expanded={open}
        aria-controls="bell-panel"
        onClick={toggle}
      >
        <Icon name="bell" />
        {unread.length ? (
          <span className="bell__count" aria-hidden="true">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          className="bell__panel"
          id="bell-panel"
          role="dialog"
          aria-label="การแจ้งเตือน"
        >
          <p className="bell__title">การแจ้งเตือน</p>
          {items === null ? (
            <p className="dash">กำลังโหลด</p>
          ) : items.length ? (
            <ul className="rows bell__list">
              {items.map((i) => (
                <li key={i.key}>
                  <Link
                    className={`rowlink${i.tone === "ok" ? " rowlink--ok" : i.tone === "warn" ? " rowlink--warn" : ""}`}
                    href={i.href}
                    onClick={() => setOpen(false)}
                  >
                    <Icon name={i.icon} className="icon--sm" />
                    <span className="rowlink__text">
                      <span>{i.text}</span>
                      {i.sub ? (
                        <span className="rowlink__sub">{i.sub}</span>
                      ) : null}
                    </span>
                    {fresh.has(i.key) ? (
                      <span className="bell__new">ใหม่</span>
                    ) : (
                      <Icon name="arrow" className="icon--sm rowlink__go" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash">
              ยังไม่มีรายการ รอบสอนที่ลงชื่อ ผลตรวจผลงาน คำตอบในห้องคุย
              และประกาศใหม่จะแสดงที่นี่
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
