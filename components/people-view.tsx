"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const SPEED = 40; // พิกเซลต่อวินาที
const HOLD = 3000; // หยุดนานเท่านี้หลังปัดหรือกดชั้นปี

// สมาชิกบนหน้าแล็บ ดูได้สองแบบ: "เลื่อน" แถวรูปใหญ่ที่เลื่อนเอง และ "ทั้งหมด" ตารางรูปเล็กแยกตามชั้นปี
// row = การ์ดของแถวเลื่อน การ์ดแรกของแต่ละชั้นปีต้องมี data-year  clones = การ์ดซ้ำท้ายแถว (data-clone) ให้วนได้ต่อเนื่อง
export function PeopleView({
  title,
  years,
  row,
  clones,
  all,
}: {
  title: ReactNode;
  years: { key: string; label: string }[];
  row: ReactNode;
  clones: ReactNode;
  all: ReactNode;
}) {
  const [view, setView] = useState<"row" | "all">("row");
  const list = useRef<HTMLUListElement>(null);
  const goTo = useRef<(left: number) => void>(() => {});

  useEffect(() => {
    const el = list.current;
    if (view !== "row" || !el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pos = el.scrollLeft;
    let target: number | null = null; // ปลายทางของลูกกลิ้งหรือปุ่มชั้นปี
    let holdUntil = 0;
    let armed = false;
    let last = performance.now();
    let frame = 0;
    // ความยาวหนึ่งรอบ = ตำแหน่งของการ์ดซ้ำใบแรก แถวสั้นที่ไม่มีการ์ดซ้ำจะไม่เลื่อนเอง
    const loop = () =>
      el.querySelector<HTMLElement>("[data-clone]")?.offsetLeft ?? 0;
    const end = () => loop() || el.scrollWidth - el.clientWidth;

    const move = (left: number) => {
      target = Math.max(0, Math.min(end(), left));
      if (still) {
        el.scrollLeft = pos = target;
        target = null;
      }
    };
    goTo.current = (left) => {
      holdUntil = performance.now() + HOLD;
      move(left);
    };

    const tick = (t: number) => {
      const dt = Math.min(t - last, 100);
      last = t;
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // ผู้ใช้ปัดเอง
      if (target !== null) {
        pos += (target - pos) * Math.min(1, dt / 80);
        if (Math.abs(target - pos) < 1) {
          pos = target;
          target = null;
        }
        el.scrollLeft = pos;
      } else if (
        !still &&
        loop() &&
        t > holdUntil &&
        !el.matches(":hover, :focus-within")
      ) {
        pos += (SPEED * dt) / 1000;
        if (pos >= loop()) pos -= loop();
        el.scrollLeft = pos;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // ลูกกลิ้งเลื่อนแถวเมื่อขยับเมาส์มาชี้ที่แถวจริงเท่านั้น แถวที่เลื่อนผ่านใต้เมาส์ตอนเลื่อนหน้าจึงไม่แย่งลูกกลิ้ง
    // สุดแถวแล้วปล่อยให้หน้าเลื่อนต่อ
    const onMove = (e: PointerEvent) => {
      if (e.movementX || e.movementY) armed = true;
    };
    const onLeave = () => {
      armed = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!armed || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const from = target ?? pos;
      if (e.deltaY < 0 ? from <= 0 : from >= end() - 1) return;
      e.preventDefault();
      move(from + e.deltaY * (e.deltaMode === 1 ? 32 : 1));
    };
    const onTouch = () => {
      target = null;
      holdUntil = performance.now() + HOLD;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchmove", onTouch);
    };
  }, [view]);

  return (
    <>
      <div className="people-head">
        {title}
        <div className="pub-jump" role="group" aria-label="แบบการแสดงสมาชิก">
          {(["row", "all"] as const).map((v) => (
            <button
              key={v}
              type="button"
              className="pub-jump__btn"
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v === "row" ? "เลื่อน" : "ทั้งหมด"}
            </button>
          ))}
        </div>
      </div>
      {view === "all" ? (
        all
      ) : (
        <>
          <div
            className="pub-jump people-years"
            role="group"
            aria-label="ไปที่ชั้นปี"
          >
            {years.map((y) => (
              <button
                key={y.key}
                type="button"
                className="pub-jump__btn"
                onClick={() => {
                  const card = list.current?.querySelector<HTMLElement>(
                    `[data-year="${y.key}"]`,
                  );
                  if (card) goTo.current(card.offsetLeft);
                }}
              >
                {y.label}
              </button>
            ))}
          </div>
          <ul className="people-row" ref={list} aria-label="สมาชิก">
            {row}
            {clones}
          </ul>
        </>
      )}
    </>
  );
}
