"use client";

import { useState } from "react";
import { Lightbox } from "@/components/gallery";
import { Icon } from "@/components/icons";

// รูปหรือไฟล์ในตารางใบสมัคร (/manage/events/<id>/responses) แสดงแค่ไอคอน ชื่อไฟล์อยู่ใน aria-label และ title
// รูปเปิดดูในหน้าต่างซ้อน ไฟล์เปิดในแท็บใหม่ ทั้งสองผ่าน /manage/events/file ซึ่งตรวจสิทธิ์กรรมการแล้วส่งต่อไปลิงก์ชั่วคราว
export function AnswerFile({
  path,
  name,
  image,
}: {
  path: string;
  name: string;
  image: boolean;
}) {
  const [open, setOpen] = useState(false);
  const src = `/manage/events/file?p=${encodeURIComponent(path)}`;
  if (!image)
    return (
      <a
        className="rtable__file"
        href={src}
        target="_blank"
        rel="noopener"
        aria-label={`เปิดไฟล์ ${name}`}
        title={name}
      >
        <Icon name="file" />
      </a>
    );
  return (
    <>
      <button
        type="button"
        className="rtable__file"
        onClick={() => setOpen(true)}
        aria-label={`ดูรูป ${name}`}
        title={name}
      >
        <Icon name="image" />
      </button>
      {open ? (
        <Lightbox images={[src]} title={name} start={0} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
