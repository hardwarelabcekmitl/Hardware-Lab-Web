import { COURSES, type CurriculumId, type Grade } from "@/lib/courses";

// ชนิดข้อมูลและค่าตั้งต้นของแนวทางรายปีอยู่ใน lib/data.ts ไฟล์นี้มีแต่ตัวช่วยที่ต้องใช้รายวิชา
export type { YearGuide } from "@/lib/data";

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
