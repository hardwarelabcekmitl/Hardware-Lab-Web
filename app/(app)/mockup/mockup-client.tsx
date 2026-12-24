"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { setMockup } from "./actions";

type View = "member" | "lead" | "committee";
const VIEWS: { value: View; label: string; note: string }[] = [
  {
    value: "member",
    label: "สมาชิก",
    note: "หน้าที่สมาชิกทั่วไปเห็น ไม่มีเมนูจัดการแล็บ",
  },
  {
    value: "lead",
    label: "หัวหน้าสาย",
    note: "เหมือนสมาชิก และตรวจผลงานกับแก้แผนที่ของสาย Embedded ได้",
  },
  {
    value: "committee",
    label: "กรรมการ",
    note: "เห็นเมนูจัดการแล็บ ตรวจผลงาน จัดการสมาชิก และแก้รายการทักษะ",
  },
];

// ตัวเปิดปิด Mockup: เลือกมุม แล้วกดปุ่มเดียว current = มุมที่เปิดอยู่ (null = ยังไม่เปิด)
// fixed = ในเครื่องที่ตั้ง HWLAB_SKIP_AUTH โหมดตัวอย่างเปิดตลอด ปิดจากหน้านี้ไม่ได้ เปลี่ยนได้แค่มุม
export function MockupSwitch({
  current,
  fixed,
}: {
  current: View | null;
  fixed: boolean;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>(current ?? "committee");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const on = current !== null || fixed;

  const go = (next: View | null, then?: string) =>
    start(async () => {
      setError("");
      const res = await setMockup(next).catch(() => ({
        error: next
          ? "เปิด Mockup ไม่สำเร็จ ลองใหม่อีกครั้ง"
          : "ออกจาก Mockup ไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      if (then) router.push(then);
      router.refresh();
    });

  return (
    <div className="mock__switch">
      <fieldset className="mock__views" disabled={pending}>
        <legend className="form__label">ดูในมุมของ</legend>
        <div className="seg">
          {VIEWS.map((v) => (
            <label key={v.value} className="seg__opt">
              <input
                type="radio"
                name="mockup-view"
                value={v.value}
                checked={view === v.value}
                onChange={() => {
                  setView(v.value);
                  // เปิดอยู่แล้ว เลือกมุมใหม่ = เปลี่ยนทันที
                  if (on) go(v.value);
                }}
              />
              <span>{v.label}</span>
            </label>
          ))}
        </div>
        <p className="hint">{VIEWS.find((v) => v.value === view)?.note}</p>
      </fieldset>
      <div className="mock__act">
        {on && !fixed ? (
          <button
            type="button"
            className="btn btn--primary"
            disabled={pending}
            onClick={() => go(null)}
          >
            <Icon name="x" />
            ออกจาก Mockup
          </button>
        ) : null}
        {!on ? (
          <button
            type="button"
            className="btn btn--primary"
            disabled={pending}
            onClick={() => go(view, "/home")}
          >
            <Icon name="eye" />
            เปิด Mockup
          </button>
        ) : null}
        {error ? (
          <p className="form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ปุ่มออกจาก Mockup ในแถบแจ้งด้านบนของทุกหน้า
export function MockupExit() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="sample-bar__exit"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setMockup(null).catch(() => null);
          router.refresh();
        })
      }
    >
      ออกจาก Mockup
    </button>
  );
}
