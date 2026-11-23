import {
  courseByCode,
  courseName,
  type Course,
  type Grade,
} from "@/lib/courses";
import type { Skill } from "@/lib/data";

// ผูกทักษะกับวิชา (แนวทาง ค ที่ Pentor เลือก 24 พ.ย. 2569)
// วิชาเดียวกันต่างหลักสูตรมีหลายรหัส แสดงชื่อเดียว ถ้าเจ้าของมีเกรดในรหัสไหน ใช้รหัสนั้น ไม่งั้นใช้รหัสแรก
export function coursesForSkill(
  skill: Pick<Skill, "courses">,
  grades: Record<string, Grade>,
): Course[] {
  const byName = new Map<string, Course>();
  for (const code of skill.courses ?? []) {
    const c = courseByCode(code);
    if (!c) continue;
    const name = courseName(c);
    const cur = byName.get(name);
    if (!cur || (!grades[cur.code] && grades[c.code])) byName.set(name, c);
  }
  return [...byName.values()];
}

// ผ่านวิชา = มีเกรดที่ไม่ใช่ F, U, W, I
export const passed = (g?: Grade) =>
  Boolean(g) && !["F", "U", "W", "I"].includes(g!);
