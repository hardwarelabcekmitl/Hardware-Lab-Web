// วันและเวลาแบบไทย เวลาไทยเสมอไม่ว่าเครื่องคนดูตั้งโซนไหน ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์
// ไม่ใช้ toLocaleString เพราะ Node กับเบราว์เซอร์ย่อชื่อวันไม่เหมือนกัน ("พฤหัส" กับ "พฤ.") หน้าจอจึงไม่ตรงกันตอนโหลด
export const WEEKDAY = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
export const WEEKDAY_FULL = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];
export const MONTH = [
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
export const MONTH_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const HOUR = 3600e3;
// ไทยไม่มีเวลาออมแสง บวก 7 ชั่วโมงแล้วอ่านแบบ UTC ได้เลย
export const bkk = (d: Date | string | number) =>
  new Date(new Date(d).getTime() + 7 * HOUR);

// "13:05"
export function hhmm(d: Date | string | number) {
  const t = bkk(d);
  return `${String(t.getUTCHours()).padStart(2, "0")}:${String(t.getUTCMinutes()).padStart(2, "0")}`;
}
// วันที่ตามเวลาไทยแบบ "2026-11-25" ใช้เป็น key ของวัน และเป็นค่าของ <input type="date">
export function dayKey(d: Date | string | number) {
  return bkk(d).toISOString().slice(0, 10);
}
// เวลาไทยของวันและเวลาที่กรอกในฟอร์ม เป็น Date จริง
export const fromBangkok = (date: string, time = "00:00") =>
  new Date(`${date}T${time}:00+07:00`);

export function dateParts(iso: Date | string | number) {
  const t = bkk(iso);
  const day = String(t.getUTCDate());
  const month = MONTH[t.getUTCMonth()];
  return {
    day,
    month,
    weekday: WEEKDAY[t.getUTCDay()],
    year: t.getUTCFullYear() + 543,
    short: `${day} ${month}`, // 25 พ.ย.
    full: `วัน${WEEKDAY_FULL[t.getUTCDay()]}ที่ ${day} ${month} ${t.getUTCFullYear() + 543}`,
  };
}

// ลิงก์เพิ่มลง Google Calendar ไม่มีข้อมูลส่วนตัว
export function googleCalendarUrl(e: {
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  place?: string;
  detail?: string;
}) {
  const z = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const ymd = (d: Date) => dayKey(d).replace(/-/g, "");
  // งานทั้งวัน: Google ใช้วันสิ้นสุดแบบไม่นับวันนั้น จึงบวกหนึ่งวัน
  const dates = e.allDay
    ? `${ymd(e.start)}/${ymd(new Date(e.end.getTime() + 24 * HOUR))}`
    : `${z(e.start)}/${z(e.end)}`;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${e.title} (HW Lab)`,
    dates,
    location: e.place ?? "",
    details: e.detail ?? "",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
