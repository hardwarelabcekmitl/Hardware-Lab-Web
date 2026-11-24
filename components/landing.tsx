"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Icon } from "@/components/icons";

type Shape = "wide" | "land" | "tall" | "square" | "fill";

// ช่องรูปของหน้าสาธารณะ มี src ก็แสดงรูป ไม่มีก็แสดงกรอบว่างพร้อมบอกว่าควรใส่รูปอะไร
// shape กำหนดสัดส่วน: wide 16:9, land 16:10, tall 3:4, square 1:1, fill เต็มกล่องแม่
export function Photo({
  src,
  alt,
  hint,
  shape,
  sizes,
  priority,
}: {
  src?: string;
  alt: string;
  hint: string;
  shape: Shape;
  sizes: string;
  priority?: boolean;
}) {
  if (src) {
    return (
      <div className={`shot shot--${shape}`}>
        {/* รูปจาก Supabase Storage ย่อมาตั้งแต่ตอนอัปโหลดแล้ว จึงไม่ผ่านตัวย่อรูปของ Vercel (แผนฟรีย่อได้ 5,000 ครั้งต่อเดือน) */}
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={src.startsWith("http")}
        />
      </div>
    );
  }
  return (
    <div
      className={`shot shot--${shape} shot--empty`}
      role="img"
      aria-label={`ยังไม่มีรูป ${hint}`}
    >
      <Icon name="image" />
      <span>{hint}</span>
    </div>
  );
}

// tags = ป้ายมุมซ้ายบน หนึ่งป้ายขึ้นไป
// การ์ดรูปที่มีป้ายมุมซ้ายบนและกล่องชื่อด้านล่าง ใส่ href แล้วทั้งใบกดไปหน้ารายละเอียดได้ และมีวงลูกศรมุมขวาบนบอกว่ากดได้
export function PhotoCard({
  href,
  tags,
  title,
  sub,
  src,
  hint,
  shape,
  sizes,
  initial,
}: {
  href?: string;
  tags: string[];
  initial?: string; // ตัวอักษรที่แสดงแทนรูปเมื่อไม่มี src (ใช้กับการ์ดสมาชิก)
  title: string;
  sub?: string;
  src?: string;
  hint: string;
  shape: Shape;
  sizes: string;
}) {
  const body = (
    <>
      <span className="work__tags">
        {tags.map((t) => (
          <span key={t} className="work__tag">
            {t}
          </span>
        ))}
      </span>
      {href ? (
        <span className="work__go" aria-hidden="true">
          <Icon name="arrow" />
        </span>
      ) : null}
      {!src && initial ? (
        <div className={`shot shot--${shape} shot--initial`} aria-hidden="true">
          {initial}
        </div>
      ) : (
        <Photo src={src} alt="" hint={hint} shape={shape} sizes={sizes} />
      )}
      <div className="work__cap">
        <h3>{title}</h3>
        {sub ? <p>{sub}</p> : null}
      </div>
    </>
  );
  return href ? (
    <Link className="work" href={href}>
      {body}
    </Link>
  ) : (
    <div className="work">{body}</div>
  );
}

// ปุ่มกระโดดไปการ์ดใบแรกของแต่ละกลุ่มในแถวที่ยาว (เช่น ชั้นปี) การ์ดต้องมี data-jump ตรงกับ key
export function JumpPills({
  rowId,
  items,
}: {
  rowId: string;
  items: { key: string; label: string }[];
}) {
  const jump = (key: string) => {
    const row = document.getElementById(rowId);
    const card = row?.querySelector<HTMLElement>(`[data-jump="${key}"]`);
    // .pub-row is positioned, so offsetLeft is measured from the row itself
    if (row && card) row.scrollTo({ left: card.offsetLeft });
  };
  return (
    <div className="pub-jump">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          className="pub-jump__btn"
          onClick={() => jump(it.key)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

// แถวการ์ดเลื่อนแนวนอน ลูกศรเลื่อนทีละเกือบเต็มแถว ใช้นิ้วปัดหรือปุ่มลูกศรบนคีย์บอร์ดได้ด้วย
// few = มีการ์ดไม่กี่ใบ ซ่อนลูกศร และบนจอกว้างจะแบ่งการ์ดเต็มแถวแทนการเลื่อน
// rowClass = class เพิ่มของแถว เช่น pub-row--people ที่การ์ดแคบกว่า
// rowId = id ของแถว ใช้คู่กับ JumpPills  lead = เนื้อหาระหว่างหัวข้อกับแถว (คำอธิบาย)
// tools = ของที่อยู่บรรทัดเดียวกับลูกศร ติดกับแถวการ์ด (เช่น ปุ่มกระโดดไปชั้นปี) ไม่ใส่ = ลูกศรอยู่บรรทัดเดียวกับหัวข้อ
export function Scroller({
  title,
  label,
  few,
  rowClass,
  rowId,
  lead,
  tools,
  children,
}: {
  title: ReactNode;
  label: string;
  few?: boolean;
  rowClass?: string;
  rowId?: string;
  lead?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
}) {
  const row = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85 });
  };
  const cls = ["pub-row", few ? "pub-row--few" : "", rowClass ?? ""]
    .filter(Boolean)
    .join(" ");
  const arrows = (
    <div className="pub-arrows" hidden={few}>
      <button
        type="button"
        className="pub-arrow"
        aria-label="เลื่อนกลับ"
        onClick={() => move(-1)}
      >
        <Icon name="chevron-left" />
      </button>
      <button
        type="button"
        className="pub-arrow"
        aria-label="เลื่อนต่อ"
        onClick={() => move(1)}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );
  return (
    <>
      <div className="pub-head">
        {title}
        {tools ? null : arrows}
      </div>
      {lead}
      {tools ? (
        <div className="pub-tools">
          {tools}
          {arrows}
        </div>
      ) : null}
      <ul className={cls} ref={row} id={rowId} aria-label={label}>
        {children}
      </ul>
    </>
  );
}
