import { courseByCode, courseName } from "@/lib/courses";
import { SKILLS } from "@/lib/data";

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
export function topicLabel(topic: string | null) {
  if (!topic) return null;
  const [kind, id] = topic.split(":");
  if (kind === "skill") return SKILLS.find((s) => s.id === id)?.name ?? null;
  if (kind === "course") {
    const c = courseByCode(id);
    return c ? courseName(c) : null;
  }
  return null;
}

// วันและเวลาแบบไทย เวลาไทยเสมอไม่ว่าเครื่องคนดูตั้งโซนไหน
// ไม่ใช้ toLocaleString เพราะ Node กับเบราว์เซอร์ย่อชื่อวันไม่เหมือนกัน ("พฤหัส" กับ "พฤ.") หน้าจอจึงไม่ตรงกันตอนโหลด
const WEEKDAY = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const WEEKDAY_FULL = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const MONTH = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];
// ไทยไม่มีเวลาออมแสง บวก 7 ชั่วโมงแล้วอ่านแบบ UTC ได้เลย
const bkk = (d: Date) => new Date(d.getTime() + 7 * 3600e3);
const hhmm = (d: Date) => {
  const t = bkk(d);
  return `${String(t.getUTCHours()).padStart(2, "0")}:${String(t.getUTCMinutes()).padStart(2, "0")}`;
};

export function dateParts(iso: string) {
  const t = bkk(new Date(iso));
  const day = String(t.getUTCDate());
  const month = MONTH[t.getUTCMonth()];
  return {
    day,
    month,
    weekday: WEEKDAY[t.getUTCDay()],
    full: `วัน${WEEKDAY_FULL[t.getUTCDay()]}ที่ ${day} ${month} ${t.getUTCFullYear() + 543}`,
  };
}
export function timeRange(s: SessionItem) {
  return `${hhmm(new Date(s.startsAt))} ถึง ${hhmm(endsAt(s))} น.`;
}

// ลิงก์เพิ่มลง Google Calendar ใส่แค่ชื่อรอบ เวลา สถานที่ และรายละเอียด ไม่มีข้อมูลส่วนตัว
export function calendarUrl(s: SessionItem, host: string) {
  const z = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${s.title} (HW Lab)`,
    dates: `${z(new Date(s.startsAt))}/${z(endsAt(s))}`,
    location: s.place,
    details: [`สอนโดย ${host}`, s.detail].filter(Boolean).join("\n\n"),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
