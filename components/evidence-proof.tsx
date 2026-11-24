import Image from "next/image";
import { Icon } from "@/components/icons";
import type { Evidence } from "@/lib/evidence-format";

// สิ่งที่ใช้ยืนยันผลงานหนึ่งชิ้น: ลิงก์ รูป หรือป้ายว่าตรวจต่อหน้า ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์
// รูปผ่านการกรองมาแล้วใน lib/evidence.ts ว่าอยู่ในที่เก็บของแล็บ จึงไม่โหลดรูปจากที่อื่น
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

// full = แสดงลิงก์เต็ม (หน้าตรวจของกรรมการ) ไม่งั้นแสดงแค่ชื่อเว็บ
export function EvidenceProof({ e, full }: { e: Evidence; full?: boolean }) {
  return (
    <span className="proof">
      {e.kind === "inperson" ? (
        <span className="proof__tag">
          <Icon name="user" className="icon--sm" />
          ตรวจต่อหน้า
        </span>
      ) : null}
      {e.url ? (
        <a
          className="proof__url"
          href={e.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {full ? e.url : host(e.url)}
        </a>
      ) : null}
      {e.photos.length ? (
        <span className="proof__photos">
          {e.photos.map((p, i) => (
            <a
              key={p}
              className="proof__photo"
              href={p}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`เปิดรูปหลักฐานที่ ${i + 1}`}
            >
              {/* รูปย่อมาแล้วตอนอัปโหลด จึงไม่ผ่านตัวย่อรูปของ Vercel */}
              <Image src={p} alt="" width={72} height={72} unoptimized />
            </a>
          ))}
        </span>
      ) : null}
    </span>
  );
}

// ลิงก์สั้นในรายการที่รับรองแล้ว: เปิดผลงาน เปิดรูป หรือบอกว่าตรวจต่อหน้า
export function ProofLink({ e }: { e: Evidence }) {
  const href = e.url || e.photos[0];
  if (!href) return <span className="cert__work">ตรวจต่อหน้า</span>;
  return (
    <a
      className="more-link cert__work"
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
    >
      {e.url ? "ดูผลงาน" : "ดูรูป"}
    </a>
  );
}
