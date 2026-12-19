"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons";

// หน้าต่างฟอร์มแบบเดียวกับที่ใช้ทั้งเว็บ (.dialog ใน app.css) ใช้ <dialog> จึงกด Esc ปิดได้และโฟกัสอยู่ข้างใน
// คลิกนอกหน้าต่างไม่ปิด กันของที่กรอกไว้หาย foot = ปุ่มท้ายหน้าต่าง
export function Modal({
  title,
  id,
  wide,
  onClose,
  onSubmit,
  children,
  foot,
}: {
  title: string;
  id: string;
  wide?: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
  foot: ReactNode;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  // ไม่สั่ง close ตอนถอดออก: โหมดพัฒนาของ React ติดตั้งสองรอบ
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      className={wide ? "dialog dialog--wide" : "dialog"}
      ref={dlg}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={onSubmit}>
        <div className="dialog__head">
          <h2 id={id}>{title}</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body">{children}</div>
        <div className="dialog__foot">{foot}</div>
      </form>
    </dialog>
  );
}
