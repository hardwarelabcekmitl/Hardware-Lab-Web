import { courseByCode, courseName } from "@/lib/courses";
import type { Skill } from "@/lib/data";
import { googleCalendarUrl, hhmm } from "@/lib/thai-date";

// รอบสอน (ตาราง sessions และ session_people ใน 0009_profiles_sessions.sql)
// คนสอนเปิดรอบ คนอื่นลงชื่อ หลังรอบเริ่มคนสอนเช็กชื่อ คนที่มาจริงได้ระดับ "กำลังเรียน" ในทักษะของรอบนั้นอัตโนมัติ
export type SessionPerson = { slug: string; attended: boolean };
export type SessionItem = {
  id: number;
  title: string;
  topic: string | null; // 'skill:<รหัส>' หรือ 'course:<รหัสวิชา>'
  detail: string;
  startsAt: string;
  minutes: number;
  place: string;
  seats: number;
  host: string; // slug ของคนสอน
  status: "open" | "cancelled";
  people: SessionPerson[];
};

export const endsAt = (s: SessionItem) =>
  new Date(new Date(s.startsAt).getTime() + s.minutes * 60000);
export const isUpcoming = (s: SessionItem, now = Date.now()) =>
  endsAt(s).getTime() > now;
export const hasStarted = (s: SessionItem, now = Date.now()) =>
  new Date(s.startsAt).getTime() <= now;

// ชื่อเรื่องของรอบ: ชื่อทักษะ หรือชื่อวิชา (ภาษาอังกฤษ)
export function topicLabel(skills: Skill[], topic: string | null) {
  if (!topic) return null;
  const [kind, id] = topic.split(":");
  if (kind === "skill") return skills.find((s) => s.id === id)?.name ?? null;
  if (kind === "course") {
    const c = courseByCode(id);
    return c ? courseName(c) : null;
  }
  return null;
}

// วันและเวลาแบบไทยอยู่ใน lib/thai-date.ts
export { dateParts } from "@/lib/thai-date";
export function timeRange(s: SessionItem) {
  return `${hhmm(s.startsAt)} ถึง ${hhmm(endsAt(s))} น.`;
}

export function calendarUrl(s: SessionItem, host: string) {
  return googleCalendarUrl({
    title: s.title,
    start: new Date(s.startsAt),
    end: endsAt(s),
    place: s.place,
    detail: [`สอนโดย ${host}`, s.detail].filter(Boolean).join("\n\n"),
  });
}
