// ชนิดข้อมูลและตัวตรวจของอีเวนต์ที่เปิดรับสมัคร ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์ (ห้าม import ไฟล์ที่เรียก Supabase ฝั่งเซิร์ฟเวอร์)
// ตาราง: open_events และ event_responses (supabase/migrations/0016_open_events.sql)
// ฟังก์ชัน submit_event_response ในฐานข้อมูลตรวจคำตอบซ้ำอีกชั้นด้วยขีดจำกัดชุดเดียวกับที่นี่

export const FIELD_TYPES = ["short", "long", "choice", "image", "file"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_LABEL: Record<FieldType, string> = {
  short: "ข้อความสั้น",
  long: "ข้อความยาว",
  choice: "ตัวเลือก",
  image: "แนบรูป",
  file: "แนบไฟล์",
};
export const FIELD_ICON: Record<FieldType, string> = {
  short: "pencil",
  long: "book",
  choice: "check",
  image: "image",
  file: "upload",
};

export type FormField = {
  id: string; // ไม่เปลี่ยนแม้แก้ชื่อ คำตอบผูกกับ id นี้
  type: FieldType;
  label: string; // คำถามที่ผู้สมัครเห็น
  column: string; // หัวคอลัมน์ในไฟล์ Excel
  required: boolean;
  options?: string[]; // เฉพาะ choice
};

export type EventLink = { label: string; url: string };

export type OpenEvent = {
  id: string;
  slug: string;
  title: string;
  tag: string;
  detail: string;
  cover?: string;
  gallery: string[];
  links: EventLink[];
  fields: FormField[];
  closesAt?: string; // ISO
  accepting: boolean;
  isPublic: boolean;
  doneMessage: string; // ข้อความหลังส่งใบสมัครสำเร็จ เขียนแบบเดียวกับ detail ว่าง = DONE_DEFAULT (0018)
  kmitlOnly: boolean; // รับเฉพาะนักศึกษา KMITL: ต้องเข้าสู่ระบบด้วยบัญชี @kmitl.ac.th ก่อนส่ง (0017)
  onePerAccount: boolean; // ส่งได้บัญชีละครั้ง ใช้ได้เมื่อ kmitlOnly (0019)
  allowEdit: boolean; // กลับมาแก้คำตอบได้จนกว่าจะปิดรับ ใช้ได้เมื่อ onePerAccount (0019)
};

// คำตอบที่เป็นไฟล์: path ใน bucket applications และชื่อไฟล์เดิม
export type FileAnswer = { path: string; name: string };
export type Answer = string | FileAnswer;
export type EventResponse = {
  id: string;
  createdAt: string;
  email?: string; // เฉพาะอีเวนต์ที่รับเฉพาะ KMITL
  updatedAt?: string; // เวลาที่ผู้สมัครแก้คำตอบครั้งล่าสุด
  answers: Record<string, Answer>;
};

export const LIMIT = {
  owners: 30,
  fields: 40,
  options: 30,
  links: 6,
  gallery: 20,
  short: 300,
  long: 5000,
  label: 200,
  column: 60,
  option: 100,
  fileMb: 10,
};

// ไฟล์ที่ช่องแนบไฟล์รับ ตรงกับ allowed_mime_types ของ bucket applications
export const FILE_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp";
export const FILE_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const newFieldId = () =>
  `f${Math.random().toString(36).slice(2, 10)}`;

// คอลัมน์แรกของไฟล์ Excel ตั้งให้เอง ช่องในฟอร์มจึงใช้ชื่อนี้ไม่ได้
export const TIME_COLUMN = "เวลาที่ส่ง";
export const EMAIL_COLUMN = "อีเมล";
export const EDITED_COLUMN = "แก้ไขล่าสุด";
// ข้อความหลังส่งใบสมัครสำเร็จ เมื่อกรรมการไม่ได้เขียนเอง
export const DONE_DEFAULT = "กรรมการแล็บจะติดต่อกลับตามช่องทางที่ระบุไว้";
export const KMITL_DOMAIN = "@kmitl.ac.th";
// คุกกี้ที่จำว่ากลับไปหน้าอีเวนต์ไหนหลังเข้าสู่ระบบ (app/auth/google/callback/route.ts)
export const APPLY_COOKIE = "hwlab-apply";
export const isEventPath = (p: string) => /^\/events\/[a-z0-9][a-z0-9-]{2,60}$/.test(p);

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// ตรวจและทำความสะอาดรายการช่องก่อนบันทึก คืนข้อความผิดพลาดถ้าใช้ไม่ได้
export function cleanFields(
  raw: unknown,
): { fields: FormField[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: "รายการช่องไม่ถูกต้อง" };
  if (raw.length > LIMIT.fields)
    return { error: `ฟอร์มมีได้ไม่เกิน ${LIMIT.fields} ช่อง` };
  const fields: FormField[] = [];
  const ids = new Set<string>();
  const columns = new Set<string>([TIME_COLUMN, EMAIL_COLUMN, EDITED_COLUMN]);
  for (const [i, r] of raw.entries()) {
    const o = (r ?? {}) as Record<string, unknown>;
    const n = i + 1;
    const type = o.type as FieldType;
    if (!FIELD_TYPES.includes(type)) return { error: `ช่องที่ ${n}: ชนิดไม่ถูกต้อง` };
    const id = str(o.id, 20);
    if (!/^f[a-z0-9]{4,12}$/.test(id) || ids.has(id))
      return { error: `ช่องที่ ${n}: รหัสช่องไม่ถูกต้อง โหลดหน้าใหม่แล้วลองอีกครั้ง` };
    ids.add(id);
    const label = str(o.label, LIMIT.label);
    if (!label) return { error: `ช่องที่ ${n}: ใส่คำถาม` };
    const column = str(o.column, LIMIT.column) || label.slice(0, LIMIT.column);
    if (columns.has(column))
      return { error: `ช่องที่ ${n}: ชื่อคอลัมน์ ${column} ซ้ำกับช่องอื่น` };
    columns.add(column);
    const field: FormField = { id, type, label, column, required: o.required === true };
    if (type === "choice") {
      const opts = Array.isArray(o.options)
        ? [...new Set(o.options.map((x) => str(x, LIMIT.option)).filter(Boolean))]
        : [];
      if (opts.length < 2) return { error: `ช่องที่ ${n}: ตัวเลือกต้องมีอย่างน้อย 2 ข้อ` };
      if (opts.length > LIMIT.options)
        return { error: `ช่องที่ ${n}: ตัวเลือกมีได้ไม่เกิน ${LIMIT.options} ข้อ` };
      field.options = opts;
    }
    fields.push(field);
  }
  return { fields };
}

export function cleanLinks(
  raw: unknown,
): { links: EventLink[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: "รายการลิงก์ไม่ถูกต้อง" };
  const links: EventLink[] = [];
  for (const r of raw) {
    const o = (r ?? {}) as Record<string, unknown>;
    const url = str(o.url, 500);
    const label = str(o.label, 60);
    if (!url && !label) continue;
    if (!isHttps(url)) return { error: `ลิงก์ ${label || url} ต้องขึ้นต้นด้วย https://` };
    links.push({ label: label || hostOf(url), url });
  }
  if (links.length > LIMIT.links)
    return { error: `ใส่ลิงก์ได้ไม่เกิน ${LIMIT.links} ลิงก์` };
  return { links };
}

export function isHttps(url: string) {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

// วันปิดรับจากช่องวันที่ในฟอร์ม: สิ้นวันนั้นตามเวลาไทย
export const closesFromDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T23:59:59+07:00` : null;

// ยังรับสมัครอยู่หรือไม่ ณ เวลา now
export const isAccepting = (e: OpenEvent, now = Date.now()) =>
  e.isPublic &&
  e.accepting &&
  (!e.closesAt || new Date(e.closesAt).getTime() > now);

// อ่านค่าจากฐานข้อมูลแบบไม่เชื่อ (กรรมการเขียนตารางตรงผ่าน API ได้) ค่าที่ผิดรูปถูกตัดทิ้ง
type Row = {
  id: string;
  slug: string;
  title: string;
  tag: string | null;
  detail: string | null;
  cover: string | null;
  gallery: string[] | null;
  links: unknown;
  fields: unknown;
  closes_at: string | null;
  accepting: boolean;
  is_public: boolean;
  kmitl_only?: boolean | null;
  done_message?: string | null;
  one_per_account?: boolean | null;
  allow_edit?: boolean | null;
};
export function toOpenEvent(r: Row, isImage: (src: string) => boolean): OpenEvent {
  const f = cleanFields(r.fields);
  const l = cleanLinks(r.links);
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    tag: r.tag || "อีเวนต์",
    detail: r.detail ?? "",
    cover: r.cover && isImage(r.cover) ? r.cover : undefined,
    gallery: (r.gallery ?? []).filter(isImage),
    links: "links" in l ? l.links : [],
    fields: "fields" in f ? f.fields : [],
    closesAt: r.closes_at ?? undefined,
    accepting: r.accepting,
    isPublic: r.is_public,
    kmitlOnly: r.kmitl_only === true,
    onePerAccount: r.kmitl_only === true && r.one_per_account === true,
    allowEdit: r.kmitl_only === true && r.one_per_account === true && r.allow_edit === true,
    doneMessage: r.done_message ?? "",
  };
}
export const EVENT_COLUMNS =
  "id, slug, title, tag, detail, cover, gallery, links, fields, closes_at, accepting, is_public, kmitl_only, done_message, one_per_account, allow_edit";
// หน้าจัดการอ่านผู้รับผิดชอบเพิ่ม (0032) หน้าสาธารณะไม่อ่านสองช่องนี้
export const ADMIN_EVENT_COLUMNS = `${EVENT_COLUMNS}, owners, shared`;

// ผู้รับผิดชอบของอีเวนต์ (0032) id เป็น people.id แบบข้อความ
export type EventAccess = { owners: string[]; shared: boolean };

export const cleanOwners = (v: unknown): string[] =>
  Array.isArray(v)
    ? [...new Set(v.map(String).filter((x) => /^[0-9]{1,12}$/.test(x)))].slice(0, LIMIT.owners)
    : [];

// จัดการอีเวนต์นี้ได้ไหม กฎเดียวกับ can_manage_event_row ใน 0032: กรรมการทุกอัน
// ผู้มีสิทธิ์ events.manage เฉพาะอันที่เป็นผู้รับผิดชอบ หรืออันที่เปิดให้ผู้มีสิทธิ์รับสมัครทุกคนเห็น
export const canManageEvent = (
  m: { perms: readonly string[]; personId: string | null },
  e: EventAccess,
) =>
  m.perms.includes("all") ||
  (m.perms.includes("events.manage") &&
    (e.shared || (m.personId !== null && e.owners.includes(m.personId))));

// ข้อความของคำตอบหนึ่งช่อง สำหรับแสดงและไฟล์ Excel
export const answerText = (a: Answer | undefined) =>
  a === undefined ? "" : typeof a === "string" ? a : a.name || "ไฟล์แนบ";
