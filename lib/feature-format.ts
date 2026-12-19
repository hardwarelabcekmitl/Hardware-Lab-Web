// รายการฟีเจอร์ของเว็บแล็บ (ตาราง web_features ใน 0026): ชนิดข้อมูล ป้าย และตัวตรวจ ใช้ได้ทั้งสองฝั่ง
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/features.ts
export type FeatureStatus = "live" | "building" | "planned" | "idea";
export type WebFeature = {
  id: number;
  title: string;
  detail: string;
  status: FeatureStatus;
  href?: string; // หน้าในเว็บที่เปิดดูได้
  owner: string; // ผู้ที่ควรคุยด้วย
};
export type FeatureInput = Omit<WebFeature, "id">;

// ลำดับที่แสดงในหน้า: เรื่องที่ยังไม่เสร็จขึ้นก่อน เพราะเป็นส่วนที่คนอาจทำซ้ำ
export const FEATURE_ORDER: FeatureStatus[] = [
  "building",
  "planned",
  "idea",
  "live",
];
export const FEATURE_STATUS: Record<FeatureStatus, string> = {
  live: "ใช้ได้แล้ว",
  building: "กำลังทำ",
  planned: "วางแผนไว้",
  idea: "กำลังพิจารณา",
};
export const FEATURE_HELP: Record<FeatureStatus, string> = {
  live: "เปิดใช้ได้ในเว็บตอนนี้",
  building: "เริ่มเขียนแล้ว ยังไม่เปิดให้ใช้",
  planned: "ตกลงว่าจะทำ ยังไม่ได้เริ่ม",
  idea: "ยังไม่ได้ตัดสินใจว่าจะทำหรือไม่",
};
export const FEATURE_LIMIT = { title: 80, detail: 300, owner: 60 } as const;
const HREF = /^\/[A-Za-z0-9/_-]{0,80}$/;

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const isStatus = (v: unknown): v is FeatureStatus =>
  v === "live" || v === "building" || v === "planned" || v === "idea";

// แถวจากฐานข้อมูล ลิงก์ตรวจซ้ำตรงนี้: รับเฉพาะทางภายในเว็บ
export function toFeature(r: Record<string, unknown>): WebFeature {
  const href = typeof r.href === "string" ? r.href : "";
  return {
    id: Number(r.id),
    title: text(r.title, FEATURE_LIMIT.title),
    detail: text(r.detail, FEATURE_LIMIT.detail),
    status: isStatus(r.status) ? r.status : "planned",
    href: HREF.test(href) ? href : undefined,
    owner: text(r.owner, FEATURE_LIMIT.owner),
  };
}

export function featureRow(
  input: FeatureInput,
): { row: Record<string, unknown> } | { error: string } {
  const title = text(input.title, FEATURE_LIMIT.title);
  if (title.length < 2) return { error: "ใส่ชื่อฟีเจอร์" };
  if (!isStatus(input.status)) return { error: "เลือกสถานะ" };
  const href = text(input.href, 81);
  if (href && !HREF.test(href))
    return { error: "ลิงก์ต้องเป็นหน้าในเว็บนี้ ขึ้นต้นด้วย / เช่น /sessions" };
  return {
    row: {
      title,
      detail: text(input.detail, FEATURE_LIMIT.detail),
      status: input.status,
      href: href || null,
      owner: text(input.owner, FEATURE_LIMIT.owner),
    },
  };
}
