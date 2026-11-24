// ชนิดข้อมูลและป้ายของปฏิทินแล็บ ใช้ได้ทั้งสองฝั่ง ตัวอ่านฐานข้อมูลอยู่ที่ lib/events.ts
// ปฏิทินแล็บ (ตาราง events ใน 0012) กรรมการเป็นคนเพิ่ม สมาชิกทุกคนเห็น
export type EventKind =
  "activity" | "deadline" | "meeting" | "closed" | "other";
export type LabEvent = {
  id: number;
  title: string;
  kind: EventKind;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  place: string;
  detail: string;
};
export const EVENT_KIND: Record<EventKind, string> = {
  activity: "กิจกรรม",
  deadline: "กำหนดส่ง",
  meeting: "ประชุม",
  closed: "ปิดแล็บ",
  other: "อื่น ๆ",
};
