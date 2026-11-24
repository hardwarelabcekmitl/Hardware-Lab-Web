// งานของแล็บ (ตาราง projects และ project_people ใน 0012) ชนิดข้อมูลและป้าย ใช้ได้ทั้งสองฝั่ง
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/projects.ts
export type ProjectKind = "client" | "competition" | "activity" | "internal";
export type ProjectStatus = "idea" | "doing" | "done" | "dropped";
export type ProjectLink = { label: string; url: string };
export type Project = {
  id: number;
  title: string;
  kind: ProjectKind;
  status: ProjectStatus;
  summary: string;
  detail: string;
  partner: string; // ทำให้ใคร หรือจัดโดยใคร
  lead: string; // slug ของหัวหน้างาน
  due: string | null; // YYYY-MM-DD
  links: ProjectLink[];
  people: { slug: string; role: string }[]; // คนในทีม ไม่รวมหัวหน้างาน
  updatedAt: string;
};

export const PROJECT_KIND: Record<ProjectKind, string> = {
  client: "งานที่รับทำ",
  competition: "งานแข่ง",
  activity: "กิจกรรม",
  internal: "งานภายในแล็บ",
};
export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  idea: "เสนอไว้",
  doing: "กำลังทำ",
  done: "เสร็จแล้ว",
  dropped: "พักไว้",
};
// ลำดับคอลัมน์ในหน้ากระดาน
export const BOARD: ProjectStatus[] = ["idea", "doing", "done"];
export const PROJECT_LIMITS = {
  title: 100,
  summary: 300,
  detail: 3000,
  partner: 120,
  links: 8,
  role: 40,
};
