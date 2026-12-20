import { isAllowedImage } from "@/lib/media";
// โปรไฟล์แบบ CV ที่สมาชิกเขียนเอง (ตาราง profiles ใน 0009_profiles_sessions.sql)
// ทุกอย่างในนี้แสดงในหน้าสาธารณะ /profile/<slug> คนทั่วไปเห็นได้ หน้าแก้ไขจึงต้องบอกเจ้าของให้ชัด
export type LinkKind =
  | "github"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "website"
  | "email"
  | "line";
export type ProfileWork = {
  title: string;
  detail: string;
  url: string;
  year: string;
};
export type Profile = {
  photo: string | null;
  headline: string;
  about: string;
  specialties: string[];
  links: Partial<Record<LinkKind, string>>;
  works: ProfileWork[];
  showCertified: boolean; // แสดงทักษะที่กรรมการรับรองในหน้าสาธารณะ (ช่อง show_certified ใน 0012)
};

export const EMPTY_PROFILE: Profile = {
  photo: null,
  headline: "",
  about: "",
  specialties: [],
  links: {},
  works: [],
  showCertified: true,
};

// ลำดับในหน้าแก้ไขและหน้าสาธารณะ
// base: ถ้าใส่แค่ชื่อผู้ใช้ จะต่อหน้าด้วยที่อยู่นี้ให้
export const LINK_KINDS: {
  id: LinkKind;
  label: string;
  icon: string;
  placeholder: string;
  base?: string;
}[] = [
  {
    id: "github",
    label: "GitHub",
    icon: "github",
    placeholder: "ชื่อผู้ใช้ หรือ https://github.com/...",
    base: "https://github.com/",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: "linkedin",
    placeholder: "https://www.linkedin.com/in/...",
    base: "https://www.linkedin.com/in/",
  },
  {
    id: "instagram",
    label: "Instagram",
    icon: "instagram",
    placeholder: "ชื่อผู้ใช้ หรือ https://instagram.com/...",
    base: "https://www.instagram.com/",
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: "facebook",
    placeholder: "https://www.facebook.com/...",
    base: "https://www.facebook.com/",
  },
  {
    id: "website",
    label: "เว็บไซต์หรือพอร์ต",
    icon: "globe",
    placeholder: "https://...",
  },
  {
    id: "email",
    label: "อีเมลติดต่อ",
    icon: "mail",
    placeholder: "name@example.com",
  },
  { id: "line", label: "LINE ID", icon: "chat", placeholder: "ไอดีไลน์" },
];

export const LIMITS = {
  headline: 80,
  about: 800,
  specialty: 30,
  specialties: 10,
  works: 10,
  workTitle: 80,
  workDetail: 300,
};

// แปลงค่าที่เจ้าของพิมพ์เป็นลิงก์ที่กดได้ ค่าที่ใช้ไม่ได้คืน null
export function normalizeLink(kind: LinkKind, raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (kind === "email")
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 120 ? v : null;
  if (kind === "line")
    return /^[\w.@-]{1,40}$/.test(v.replace(/^@/, "")) ? v : null;
  const base = LINK_KINDS.find((k) => k.id === kind)?.base;
  const withScheme = /^https?:\/\//i.test(v)
    ? v
    : base && /^[\w.-]+$/.test(v.replace(/^@/, ""))
      ? base + v.replace(/^@/, "")
      : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString().slice(0, 300);
  } catch {
    return null;
  }
}

// ลิงก์ที่ใช้ในหน้าสาธารณะ: อีเมลเป็น mailto, LINE เปิดหน้าเพิ่มเพื่อน
export function hrefOf(kind: LinkKind, value: string) {
  if (kind === "email") return `mailto:${value}`;
  if (kind === "line")
    return `https://line.me/ti/p/~${encodeURIComponent(value.replace(/^@/, ""))}`;
  return value;
}

// ตัดข้อความยาวของลิงก์ให้เหลือส่วนที่อ่านแล้วรู้ว่าเป็นของใคร เช่น github.com/pentor
// รหัสท้ายลิงก์ที่เครื่องสร้าง (Notion ใส่เลขฐานสิบหก 32 ตัว บางเว็บใส่ UUID) ไม่ช่วยให้อ่านรู้เรื่อง จึงตัดออกจากข้อความที่แสดง
// ลิงก์จริงใน href ยังเป็นค่าเต็ม ถ้าข้อความยังยาว CSS (.cv-link__text) จะตัดท้ายด้วยจุดไข่ปลา
const MACHINE_ID =
  /[-_/]?(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
export function shortLink(kind: LinkKind, value: string) {
  if (kind === "email" || kind === "line") return value;
  try {
    const u = new URL(value);
    const path = u.pathname.replace(/\/$/, "").replace(MACHINE_ID, "");
    return u.hostname.replace(/^www\./, "") + path;
  } catch {
    return value;
  }
}

// อ่านแถวจากฐานข้อมูลแบบระวัง ค่าที่รูปแบบผิดถูกทิ้ง
export function toProfile(
  row: Record<string, unknown> | null | undefined,
): Profile {
  if (!row) return EMPTY_PROFILE;
  const str = (v: unknown, n: number) =>
    typeof v === "string" ? v.slice(0, n) : "";
  // ตรวจค่าซ้ำตอนอ่าน เพราะเจ้าของแถวเขียนตาราง profiles ตรงผ่าน API ของฐานข้อมูลได้ ไม่ต้องผ่าน saveProfile
  // ลิงก์ที่ไม่ใช่ http(s) อีเมล หรือ LINE จะไม่แสดง รูปแสดงเฉพาะที่อยู่ในที่เก็บของแล็บ
  const links: Profile["links"] = {};
  const rawLinks = (row.links ?? {}) as Record<string, unknown>;
  for (const k of LINK_KINDS) {
    const v = rawLinks[k.id];
    const clean = typeof v === "string" ? normalizeLink(k.id, v) : null;
    if (clean) links[k.id] = clean;
  }
  const webUrl = (v: unknown) =>
    typeof v === "string" && /^https?:\/\//i.test(v) ? v.slice(0, 300) : "";
  return {
    photo:
      typeof row.photo === "string" && isAllowedImage(row.photo)
        ? row.photo
        : null,
    showCertified: row.show_certified !== false,
    headline: str(row.headline, LIMITS.headline),
    about: str(row.about, LIMITS.about),
    specialties: Array.isArray(row.specialties)
      ? row.specialties
          .filter((s): s is string => typeof s === "string")
          .slice(0, LIMITS.specialties)
      : [],
    links,
    works: Array.isArray(row.works)
      ? (row.works as Record<string, unknown>[])
          .slice(0, LIMITS.works)
          .map((w) => ({
            title: str(w?.title, LIMITS.workTitle),
            detail: str(w?.detail, LIMITS.workDetail),
            url: webUrl(w?.url),
            year: str(w?.year, 10),
          }))
      : [],
  };
}

export const hasProfile = (p: Profile) =>
  Boolean(
    p.headline ||
    p.about ||
    p.specialties.length ||
    p.works.length ||
    Object.keys(p.links).length,
  );
