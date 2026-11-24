import type { Catalog } from "@/lib/catalog";
import { trackName } from "@/lib/derive";

// ผลงานที่สมาชิกส่งให้กรรมการประเมิน (ตาราง skill_evidence ใน 0010_skill_evidence.sql)
// ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์ ตัวอ่านฐานข้อมูลอยู่ที่ lib/evidence.ts
export type EvidenceStatus = "pending" | "approved" | "rejected";
// work = ส่งงาน (ลิงก์หรือรูป), inperson = ขอให้ตรวจต่อหน้า หรือกรรมการรับรองหลังดูต่อหน้า (0013)
export type EvidenceKind = "work" | "inperson";
export const MAX_EVIDENCE_PHOTOS = 4;
export type Evidence = {
  id: number;
  person: string; // slug
  target: string; // 'skill:<รหัส>' หรือ 'track:<สาย>:<หัวข้อ>'
  level: 2 | 3;
  kind: EvidenceKind;
  url: string; // ว่าง = ไม่มีลิงก์ (ส่งรูป หรือตรวจต่อหน้า)
  photos: string[]; // รูปหลักฐานใน Storage ของแล็บ
  note: string;
  status: EvidenceStatus;
  reviewNote: string;
  reviewer: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export const EVIDENCE_LEVEL: Record<2 | 3, string> = {
  2: "ทำได้เอง",
  3: "สอนได้",
};
export const STATUS_LABEL: Record<EvidenceStatus, string> = {
  pending: "รอตรวจ",
  approved: "ผ่าน",
  rejected: "ยังไม่ผ่าน",
};

// ชื่อของเรื่องที่ส่ง เช่น "บัดกรีอุปกรณ์แบบเสียบขา" หรือ "Embedded: GPIO"
export function targetLabel(catalog: Catalog, target: string) {
  const [kind, a, b] = target.split(":");
  if (kind === "skill")
    return catalog.skills.find((s) => s.id === a)?.name ?? a;
  if (kind === "track") {
    const node = catalog.maps[a]?.nodes.find((n) => n.id === b);
    return `${trackName(a)}: ${node?.name ?? b}`;
  }
  return target;
}
export const targetHref = (target: string) => {
  const [kind, a] = target.split(":");
  return kind === "track" ? `/tracks/${a}` : `/skills/${a}`;
};

// สถานะของเรื่องหนึ่งของคนหนึ่ง: ผ่านระดับสูงสุดเท่าไร และมีอันที่รอตรวจไหม
export function progressOf(list: Evidence[], person: string, target: string) {
  const mine = list.filter((e) => e.person === person && e.target === target);
  const approved = mine
    .filter((e) => e.status === "approved")
    .reduce((m, e) => Math.max(m, e.level), 0);
  return {
    approved,
    pending: mine.some((e) => e.status === "pending"),
    items: mine,
  };
}
