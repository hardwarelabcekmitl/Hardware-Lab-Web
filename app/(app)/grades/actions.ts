"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { getMember } from "@/lib/auth";
import { GRADES, canonicalCode, type Grade } from "@/lib/courses";
import { dbMessage } from "@/lib/db-error";
import { createSupabaseServer } from "@/lib/supabase/server";

const MIGRATION = "0008_courses_grades_notes.sql";

// บันทึกเกรดของตัวเอง รับแค่รหัสวิชา ชื่อวิชาบน transcript และเกรด ไฟล์ transcript อ่านในเบราว์เซอร์และไม่ถูกส่งมาที่นี่
export async function saveGrades(
  rows: { code: string; grade: string; name?: string }[],
): Promise<{ error?: string; saved?: number }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const clean = new Map<string, { grade: Grade; name: string | null }>();
  for (const r of rows ?? []) {
    if (
      !/^\d{8}$/.test(r.code) ||
      !(GRADES as readonly string[]).includes(r.grade)
    )
      continue;
    const name =
      String(r.name ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120) || null;
    clean.set(canonicalCode(r.code), { grade: r.grade as Grade, name });
  }
  if (!clean.size) return { error: "ไม่มีแถวที่บันทึกได้" };
  if (clean.size > 120) return { error: "มากเกินไป ครั้งละไม่เกิน 120 วิชา" };
  const supabase = await createSupabaseServer();
  const now = new Date().toISOString();
  const { error } = await supabase.from("member_grades").upsert(
    [...clean].map(([course_code, r]) => ({
      student_id: member.studentId,
      course_code,
      grade: r.grade,
      course_name: r.name,
      updated_at: now,
    })),
  );
  return error
    ? { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION) }
    : { saved: clean.size };
}

export async function deleteGrade(code: string): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("member_grades")
    .delete()
    .eq("student_id", member.studentId)
    .eq("course_code", code);
  return error ? { error: dbMessage("ลบไม่สำเร็จ", error, MIGRATION) } : {};
}
