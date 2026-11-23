import { COURSES, type CurriculumId, type Grade } from "@/lib/courses";

// แนวทางรายปี (แนวทาง ก ที่ Pentor เลือก 24 พ.ย. 2569): แต่ละปีเรียนวิชาอะไร และแล็บอยากให้ทำอะไรได้เพิ่ม
// รายการทักษะของแต่ละปีเป็นร่างแรกที่ Claude จัดจากความยากและลำดับวิชาในหลักสูตร รอกรรมการแล็บปรับ
// ปี 3 และ 4 ผูกกับสายที่สมาชิกเลือกในโปรไฟล์: ทำหัวข้อในแผนที่ของสายให้กรรมการรับรอง
export type YearGuide = {
  year: 1 | 2 | 3 | 4;
  focus: string;
  skills: string[]; // รหัสใน SKILLS
  trackNodes: number; // จำนวนหัวข้อในแผนที่ของสายที่ควรผ่านภายในปีนี้ (นับสะสม)
};

export const YEAR_GUIDE: YearGuide[] = [
  {
    year: 1,
    focus: "จับเครื่องมือให้คล่องและปลอดภัย",
    skills: ["safety", "solder", "breadboard", "multimeter", "psu"],
    trackNodes: 0,
  },
  {
    year: 2,
    focus: "อ่านวงจรและเอกสารของชิปเป็น เก็บงานเป็นระบบ",
    skills: ["datasheet", "schematic", "digital", "git"],
    trackNodes: 0,
  },
  {
    year: 3,
    focus: "เขียนโปรแกรมบนบอร์ดได้ แล้วเลือกสายที่จะไปต่อ",
    skills: ["mcu", "serial"],
    trackNodes: 2,
  },
  {
    year: 4,
    focus: "ลงลึกในสายของตัวเอง และมีผลงานที่ให้คนอื่นดูได้",
    skills: [],
    trackNodes: 5,
  },
];

// เดาว่าสมาชิกเรียนหลักสูตรไหน จากรหัสวิชาในเกรดที่นำเข้า ไม่มีเกรดใช้ CE 2569
export function guessCurriculum(grades: Record<string, Grade>): CurriculumId {
  const codes = Object.keys(grades);
  if (!codes.length) return "ce69";
  const score = (id: CurriculumId) =>
    codes.filter((code) => COURSES.find((c) => c.code === code)?.in[id]?.year)
      .length;
  return (["ce69", "ce64", "cyber"] as const).reduce(
    (best, id) => (score(id) > score(best) ? id : best),
    "ce69" as CurriculumId,
  );
}

// วิชาในแผนการเรียนของปีนั้น เรียงตามเทอม
export const coursesOfYear = (cur: CurriculumId, year: number) =>
  COURSES.filter((c) => c.in[cur]?.year === year).sort(
    (a, b) =>
      (a.in[cur]!.term ?? 0) - (b.in[cur]!.term ?? 0) ||
      a.code.localeCompare(b.code),
  );
