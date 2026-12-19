import Image from "next/image";
import type { Member } from "@/lib/data";
import type { InvItem, Loan } from "@/lib/inventory-format";

// ชิ้นส่วนเล็กที่หน้ารายการอุปกรณ์และรายการยืมคืนใช้ร่วมกัน

// ชื่อผู้ยืม: ชื่อเล่นของสมาชิก หรือชื่อของผู้ที่ไม่ใช่สมาชิก
export const borrowerName = (l: Loan, members: Member[]) =>
  l.ext
    ? `${l.ext.name} (ผู้ที่ไม่ใช่สมาชิก)`
    : (members.find((m) => m.id === l.borrower)?.nick ?? "สมาชิกที่ออกจากแล็บแล้ว");

// "มัลติมิเตอร์ดิจิทัล 2 เครื่อง"
export const itemLine = (item: InvItem | undefined, qty: number) =>
  item ? `${item.name} ${qty} ${item.unit}` : `อุปกรณ์ที่ถูกลบ ${qty}`;

// รูปสภาพอุปกรณ์ กดเปิดรูปเต็มในแท็บใหม่
export function LoanPhotos({
  photos,
  label,
}: {
  photos: string[];
  label: string;
}) {
  if (!photos.length) return null;
  return (
    <span className="proof__photos" aria-label={label}>
      {photos.map((p, i) => (
        <a
          key={p}
          className="proof__photo"
          href={p}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label} รูปที่ ${i + 1}`}
        >
          <Image src={p} alt="" width={72} height={72} unoptimized />
        </a>
      ))}
    </span>
  );
}
