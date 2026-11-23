import data from "./courses.json";

// รายวิชาของภาค ดึงจากเล่มหลักสูตร 3 เล่ม (24 พ.ย. 2569) ด้วยสคริปต์ ไม่ได้พิมพ์เอง
// ce69 = วิศวกรรมคอมพิวเตอร์ 2569, ce64 = วิศวกรรมคอมพิวเตอร์ 2564, cyber = วิศวกรรมคอมพิวเตอร์และความปลอดภัยไซเบอร์
// วิชาที่อยู่หลายหลักสูตรมีแถวเดียว ช่อง in บอกว่าอยู่หลักสูตรไหน หมวดไหน และอยู่ปีไหนเทอมไหนในแผนการเรียน (ถ้ามี)
export type CurriculumId = "ce69" | "ce64" | "cyber";
export type Course = {
  code: string;
  th: string;
  en: string;
  credits: number;
  hours: string; // บรรยาย-ปฏิบัติ-ศึกษาด้วยตนเอง
  in: Partial<
    Record<CurriculumId, { group: string; year?: number; term?: number }>
  >;
};

export const CURRICULA: { id: CurriculumId; name: string; short: string }[] = [
  { id: "ce69", name: "วิศวกรรมคอมพิวเตอร์ หลักสูตร 2569", short: "CE 2569" },
  { id: "ce64", name: "วิศวกรรมคอมพิวเตอร์ หลักสูตร 2564", short: "CE 2564" },
  {
    id: "cyber",
    name: "วิศวกรรมคอมพิวเตอร์และความปลอดภัยไซเบอร์",
    short: "CE Cyber",
  },
];

export const COURSES = data as Course[];
const byCode = new Map(COURSES.map((c) => [c.code, c]));

// รหัสที่ transcript จริงพิมพ์ไม่ตรงกับเล่มหลักสูตร: { รหัสบน transcript: รหัสในเล่ม }
// 01076001: เล่ม 2564 บอกว่ายกเลิกแล้วใช้ 01076101 แทน แต่ transcript รุ่น 67 ยังพิมพ์ 01076001 (เจอจาก transcript ของ Pentor 24 พ.ย. 2569)
// เจอรหัสแบบนี้เพิ่ม ให้เติมที่นี่ เกรดจะถูกเก็บด้วยรหัสในเล่ม จึงค้นหาคนเรียนวิชาเดียวกันได้ครบ
const ALIASES: Record<string, string> = { "01076001": "01076101" };
export const canonicalCode = (code: string) => ALIASES[code] ?? code;
export const courseByCode = (code: string) => byCode.get(canonicalCode(code));

export const GRADES = [
  "A",
  "B+",
  "B",
  "C+",
  "C",
  "D+",
  "D",
  "F",
  "S",
  "U",
  "W",
  "I",
  "P",
] as const;
export type Grade = (typeof GRADES)[number];
// เกรดที่มีแต้ม ใช้จัดลำดับว่าใครถนัดวิชานี้
export const GRADE_POINT: Partial<Record<Grade, number>> = {
  A: 4,
  "B+": 3.5,
  B: 3,
  "C+": 2.5,
  C: 2,
  "D+": 1.5,
  D: 1,
  F: 0,
};

// ชื่อวิชาใช้ภาษาอังกฤษเป็นหลัก (Pentor ตัดสินใจ 24 พ.ย. 2569) ชื่อไทยเป็นบรรทัดรอง
// เล่มหลักสูตรและ transcript พิมพ์ตัวใหญ่ทั้งหมด แปลงเป็นตัวใหญ่ต้นคำให้อ่านง่าย แต่คงตัวย่อไว้
const SMALL = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "by",
  "for",
  "in",
  "into",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);
const ACRONYMS: Record<string, string> = {
  IT: "IT",
  ICT: "ICT",
  HDL: "HDL",
  API: "API",
  IP: "IP",
  IOT: "IoT",
  UX: "UX",
  UI: "UI",
  AI: "AI",
  PCB: "PCB",
  GPS: "GPS",
  DEVOPS: "DevOps",
  REST: "REST",
  II: "II",
  III: "III",
  IV: "IV",
};
export function titleCase(raw: string) {
  return raw
    .toLowerCase()
    .split(/(\s+|-|\/)/)
    .map((w, i) => {
      const up = w.toUpperCase();
      if (ACRONYMS[up]) return ACRONYMS[up];
      if (i > 0 && SMALL.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join("");
}
export const courseName = (c: Pick<Course, "en" | "th">) =>
  c.en ? titleCase(c.en) : c.th;
