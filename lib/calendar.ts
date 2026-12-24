import { EVENT_KIND, type EventKind, type LabEvent } from "@/lib/event-format";
import { PROJECT_KIND, type Project } from "@/lib/project-format";
import { endsAt, type SessionItem } from "@/lib/session-format";
import {
  MONTH_FULL,
  dateParts,
  dayKey,
  fromBangkok,
  hhmm,
} from "@/lib/thai-date";

// ปฏิทินแล็บ: รวมสามอย่างเป็นรายการเดียว คือกิจกรรมที่กรรมการเพิ่ม (ตาราง events) รอบสอน และกำหนดส่งของงาน
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งสองฝั่ง วันทั้งหมดคิดตามเวลาไทย
export type CalKind = EventKind | "session" | "project";
export type CalItem = {
  key: string;
  kind: CalKind;
  title: string;
  start: string; // ISO
  end: string | null;
  allDay: boolean;
  place: string;
  detail: string;
  href?: string; // หน้าที่ไปต่อ (รอบสอน งาน)
  event?: LabEvent; // มีเมื่อเป็นกิจกรรมจากตาราง events กรรมการแก้และลบได้
};
export const CAL_KIND: Record<CalKind, string> = {
  ...EVENT_KIND,
  session: "รอบสอน",
  project: "กำหนดส่งงาน",
};

export const isMonth = (m: unknown): m is string =>
  typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const monthOf = (t: number) => dayKey(t).slice(0, 7);
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_FULL[m - 1]} ${y + 543}`;
}

const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// ตารางของเดือน: สัปดาห์เริ่มวันจันทร์ รวมวันของเดือนข้างเคียงที่อยู่ในสัปดาห์แรกและสัปดาห์สุดท้าย
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const tail = 6 - ((new Date(`${last}T00:00:00Z`).getUTCDay() + 6) % 7);
  const start = addDays(first, -lead);
  const total = lead + Number(last.slice(8)) + tail;
  const days = Array.from({ length: total }, (_, i) => {
    const key = addDays(start, i);
    return { key, day: Number(key.slice(8)), inMonth: key.startsWith(month) };
  });
  const weeks: (typeof days)[] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return {
    weeks,
    from: fromBangkok(start).getTime(),
    to: fromBangkok(addDays(start, total)).getTime(),
    first,
    last,
  };
}

export function toCalItems(
  events: LabEvent[],
  sessions: SessionItem[],
  projects: Project[],
): CalItem[] {
  return [
    ...events.map((e): CalItem => ({
      key: `e${e.id}`,
      kind: e.kind,
      title: e.title,
      start: e.startsAt,
      end: e.endsAt,
      allDay: e.allDay,
      place: e.place,
      detail: e.detail,
      event: e,
    })),
    ...sessions
      .filter((s) => s.status === "open")
      .map((s): CalItem => ({
        key: `s${s.id}`,
        kind: "session",
        title: s.title,
        start: s.startsAt,
        end: endsAt(s).toISOString(),
        allDay: false,
        place: s.place,
        detail: s.detail,
        href: "/sessions",
      })),
    ...projects
      .filter((p) => p.due && (p.status === "idea" || p.status === "doing"))
      .map((p): CalItem => ({
        key: `p${p.id}`,
        kind: "project",
        title: p.title,
        start: fromBangkok(p.due!).toISOString(),
        end: null,
        allDay: true,
        place: "",
        detail: PROJECT_KIND[p.kind],
        href: `/projects/${p.id}`,
      })),
  ].sort((a, b) => a.start.localeCompare(b.start));
}

// รายการของแต่ละวัน งานหลายวันขึ้นทุกวันที่อยู่ในช่วง (ไม่เกิน 31 วัน)
// งานที่มีเวลาและสั้นกว่าหนึ่งวัน ขึ้นเฉพาะวันที่เริ่ม แม้จะเลิกหลังเที่ยงคืน
export function byDay(items: CalItem[]) {
  const out: Record<string, CalItem[]> = {};
  for (const it of items) {
    const a = dayKey(it.start);
    const short =
      !it.allDay &&
      it.end !== null &&
      new Date(it.end).getTime() - new Date(it.start).getTime() < 864e5;
    const b = it.end && !short ? dayKey(it.end) : a;
    for (let k = a, i = 0; k <= b && i < 31; k = addDays(k, 1), i++)
      (out[k] ??= []).push(it);
  }
  return out;
}

// เวลาของรายการเป็นข้อความ เช่น "13:00 ถึง 15:00 น."
export function timeText(it: CalItem) {
  const a = dayKey(it.start);
  const b = it.end ? dayKey(it.end) : a;
  if (it.allDay)
    return b !== a ? `ทั้งวัน ถึง ${dateParts(it.end!).short}` : "ทั้งวัน";
  if (!it.end) return `${hhmm(it.start)} น.`;
  return b !== a
    ? `${hhmm(it.start)} น. ถึง ${dateParts(it.end).short} ${hhmm(it.end)} น.`
    : `${hhmm(it.start)} ถึง ${hhmm(it.end)} น.`;
}
