import { getMember } from "@/lib/auth";
import type { Grade } from "@/lib/courses";
import { hasSupabase, skipAuth } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// เกรดรายวิชา (ตาราง member_grades ใน 0008) เห็นได้เฉพาะเจ้าของกับกรรมการ กฎของตารางบังคับอีกชั้น
export type GradeRow = {
  student_id: string;
  course_code: string;
  grade: Grade;
};

// เกรดของตัวเอง { รหัสวิชา: เกรด }
export async function getMyGrades(): Promise<Record<string, Grade>> {
  const member = await getMember();
  if (!member || !hasSupabase || skipAuth) return {};
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("member_grades")
    .select("course_code, grade")
    .eq("student_id", member.studentId);
  return Object.fromEntries(
    (data ?? []).map((r) => [r.course_code, r.grade as Grade]),
  );
}

// เกรดของตัวเองพร้อมชื่อวิชาบน transcript สำหรับหน้าเกรดของฉัน
export async function getMyGradeList(): Promise<
  { code: string; grade: Grade; name: string | null }[]
> {
  const member = await getMember();
  if (!member || !hasSupabase || skipAuth) return [];
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("member_grades")
    .select("course_code, grade, course_name")
    .eq("student_id", member.studentId)
    .order("course_code");
  return (data ?? []).map((r) => ({
    code: r.course_code,
    grade: r.grade as Grade,
    name: r.course_name,
  }));
}

// เกรดของทุกคน สำหรับกรรมการเท่านั้น { slug ของการ์ด: { รหัสวิชา: เกรด } } คนที่ไม่ใช่กรรมการได้ค่าว่าง
export async function getAllGradesForCommittee(): Promise<
  Record<string, Record<string, Grade>>
> {
  const member = await getMember();
  if (member?.role !== "committee" || !hasSupabase || skipAuth) return {};
  const supabase = await createSupabaseServer();
  const [{ data: grades }, { data: people }] = await Promise.all([
    supabase.from("member_grades").select("student_id, course_code, grade"),
    supabase.from("members").select("student_id, person_slug"),
  ]);
  const slugOf = new Map(
    (people ?? []).map((p) => [p.student_id, p.person_slug as string | null]),
  );
  const out: Record<string, Record<string, Grade>> = {};
  (grades ?? []).forEach((g) => {
    const slug = slugOf.get(g.student_id);
    if (slug) (out[slug] ??= {})[g.course_code] = g.grade as Grade;
  });
  return out;
}
