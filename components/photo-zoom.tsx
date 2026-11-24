"use client";

import { useState, type ReactNode } from "react";
import { Lightbox } from "@/components/gallery";

// รูปที่กดแล้วเปิดดูเต็มจอ (Pentor ขอ 25 พ.ย. 2569) ครอบรูปย่อที่มีอยู่ เช่น รูปโปรไฟล์ของสมาชิก
// src = รูปขนาดเต็ม ไม่มี src ก็แสดงของข้างในเฉย ๆ ไม่เป็นปุ่ม
export function PhotoZoom({
  src,
  label,
  block,
  children,
}: {
  src?: string;
  label: string; // เช่น "รูปของกัตจัง"
  block?: boolean; // ปุ่มกว้างเต็มกล่องแม่ (รูปใหญ่ในหน้าสาธารณะ)
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (!src) return <>{children}</>;
  return (
    <>
      <button
        type="button"
        className={block ? "zoom zoom--block" : "zoom"}
        aria-label={`ดู${label}แบบเต็มจอ`}
        title="กดเพื่อดูรูปเต็มจอ"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open ? (
        <Lightbox
          images={[src]}
          title={label}
          start={0}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
