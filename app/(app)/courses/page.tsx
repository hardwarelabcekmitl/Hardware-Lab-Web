import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { COURSES } from "@/lib/courses";
import { getMyGrades } from "@/lib/grades";
import { getNotes } from "@/lib/notes";
import { CoursesClient } from "./courses-client";

export const metadata: Metadata = { title: "วิชา" };

// รายวิชาของภาคจากเล่มหลักสูตร 3 เล่ม พร้อมจำนวนความเห็นและลิงก์ และเกรดของตัวเอง
export default async function CoursesPage() {
  const [member, grades, notes] = await Promise.all([
    getMember(),
    getMyGrades(),
    getNotes("course:"),
  ]);
  const counts: Record<string, number> = {};
  notes.forEach((n) => {
    const code = n.target.slice("course:".length);
    counts[code] = (counts[code] ?? 0) + 1;
  });
  return (
    <CoursesClient
      courses={COURSES}
      counts={counts}
      grades={grades}
      committee={isCommittee(member)}
    />
  );
}
