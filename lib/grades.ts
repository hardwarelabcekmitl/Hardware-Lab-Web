import { getMember } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { sampleOn } from "@/lib/sample-mode";
import type { Grade } from "@/lib/courses";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleAllGrades, sampleMyGrades } from "@/lib/dev-sample";

// เกรดรายวิชา (ตาราง member_grades ใน 0008) เห็นได้เฉพาะเจ้าของกับกรรมการ กฎของตารางบังคับอีกชั้น
export type GradeRow = {
  student_id: string;
  course_code: string;
  grade: Grade;
};

// เกรดของตัวเอง { รหัสวิชา: เกรด }
export async function getMyGrades(): Promise<Record<string, Grade>> {
  const member = await getMember();
  if (await sampleOn()) return sampleMyGrades();
  if (!member || !hasSupabase) return {};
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
  if (await sampleOn())
    return Object.entries(sampleMyGrades()).map(([code, grade]) => ({
      code,
      grade,
      name: null,
    }));
  if (!member || !hasSupabase) return [];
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

// เกรดของทุกคน สำหรับกรรมการเท่านั้น { id ของการ์ด: { รหัสวิชา: เกรด } } คนที่ไม่ใช่กรรมการได้ค่าว่าง
export async function getAllGradesForCommittee(): Promise<
  Record<string, Record<string, Grade>>
> {
  const member = await getMember();
  if (!can(member?.perms, "grades.view")) return {};
  if (await sampleOn()) return sampleAllGrades();
  if (!hasSupabase) return {};
  const supabase = await createSupabaseServer();
  // 0022: ผูกเกรดกับ people.id ในฐานข้อมูล ผู้ที่มีสิทธิ์ดูเกรดไม่ต้องเห็นรหัสนักศึกษา
  const overview = await supabase.rpc("grades_overview");
  if (!overview.error) {
    const out: Record<string, Record<string, Grade>> = {};
    for (const g of (overview.data ?? []) as { person_id: number; course_code: string; grade: string }[])
      (out[String(g.person_id)] ??= {})[g.course_code] = g.grade as Grade;
    return out;
  }
  // ก่อนรัน 0022: อ่านจากตาราง members แบบเดิม (กรรมการเท่านั้นที่อ่านได้)
  const [{ data: grades }, { data: people }] = await Promise.all([
    supabase.from("member_grades").select("student_id, course_code, grade"),
    supabase.from("members").select("student_id, person_id"),
  ]);
  const slugOf = new Map(
    (people ?? []).map((p) => [p.student_id, p.person_id == null ? null : String(p.person_id)]),
  );
  const out: Record<string, Record<string, Grade>> = {};
  (grades ?? []).forEach((g) => {
    const slug = slugOf.get(g.student_id);
    if (slug) (out[slug] ??= {})[g.course_code] = g.grade as Grade;
  });
  return out;
}
