import type { Catalog } from "@/lib/catalog";
import { trackById } from "@/lib/derive";

// คลังความรู้ของแล็บ (ตาราง guides ใน 0013_evidence_photos_guides.sql) ชนิดข้อมูลและป้าย ใช้ได้ทั้งสองฝั่ง
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/guides.ts
export type GuideKind = "howto" | "lesson" | "handbook";
export type GuideAudience = "members" | "committee";
export type Guide = {
  id: number;
  title: string;
  kind: GuideKind;
  audience: GuideAudience;
  about: string | null; // 'skill:<รหัส>', 'track:<สาย>' หรือ 'project:<id>'
  summary: string;
  body: string; // ว่างในรายการ (หน้ารายการไม่โหลดเนื้อหา)
  author: string | null; // id ของการ์ดผู้เขียน
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export const GUIDE_KIND: Record<GuideKind, string> = {
  howto: "วิธีทำ",
  lesson: "บทเรียนจากงาน",
  handbook: "คู่มือแล็บ",
};
export const GUIDE_KIND_NOTE: Record<GuideKind, string> = {
  howto: "ขั้นตอนทำเรื่องหนึ่งให้สำเร็จ เช่น ตั้งค่าเครื่องมือ บัดกรีชิ้นส่วนเล็ก",
  lesson: "สิ่งที่ได้เรียนรู้หลังจบงาน งานแข่ง หรือกิจกรรม",
  handbook: "กติกาและขั้นตอนของแล็บ เขียนได้เฉพาะกรรมการ",
};
export const GUIDE_LIMITS = { title: 120, summary: 200, body: 20000 };
export const ABOUT_RE =
  /^(skill:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}|project:[0-9]{1,9})$/;

// โครงเริ่มต้นของแต่ละชนิด ช่วยให้คนเขียนไม่ต้องเริ่มจากหน้าว่าง
export const GUIDE_TEMPLATE: Record<GuideKind, string> = {
  howto: `## ใช้เมื่อไร


## สิ่งที่ต้องมี
- 

## ขั้นตอน
1. 

## ข้อควรระวัง
- 

## อ้างอิง
`,
  lesson: `## งานนี้คืออะไร


## สิ่งที่ได้ผล
- 

## สิ่งที่ไม่ได้ผล
- 

## ถ้าทำอีกครั้งจะเปลี่ยนอะไร
- 

## ไฟล์และลิงก์ของงาน
`,
  handbook: `## เรื่องนี้ใช้เมื่อไร


## ขั้นตอน
1. 

## ผู้รับผิดชอบและช่องทางติดต่อ
- 

## หมายเหตุ
`,
};

// ชื่อของเรื่องที่คู่มือเกี่ยวข้อง projects = ชื่องานตาม id (ถ้ามี)
export function aboutLabel(
  catalog: Catalog,
  about: string | null,
  projects?: Record<number, string>,
) {
  if (!about) return "";
  const [kind, a] = about.split(":");
  if (kind === "skill")
    return catalog.skills.find((s) => s.id === a)?.name ?? a;
  if (kind === "track") return `สาย ${trackById(a)?.name ?? a}`;
  if (kind === "project") return projects?.[Number(a)] ?? `งานเลขที่ ${a}`;
  return about;
}
export const aboutHref = (about: string) => {
  const [kind, a] = about.split(":");
  if (kind === "track") return `/tracks/${a}`;
  if (kind === "project") return `/projects/${a}`;
  return "/basics";
};
