import { cache } from "react";
import { MEMBER_EMAIL_DOMAIN, hasSupabase, skipAuth } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// สมาชิกที่ล็อกอินอยู่ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// คนที่เข้าได้ต้องผ่านสองข้อ: ล็อกอินด้วย Google ที่อีเมลลงท้าย @kmitl.ac.th และมีแถวของตัวเองในตาราง members
// (ตาราง: supabase/migrations/0002_members_login.sql กฎของตารางให้แต่ละคนอ่านได้เฉพาะแถวของตัวเอง)
export type Member = {
  studentId: string;
  email: string;
  nickname: string;
  year: string; // '1' ถึง '4' หรือ 'grad'
  personSlug: string | null; // การ์ดในหน้าสาธารณะ /people/<slug> ถ้ามี
  role: "member" | "committee";
};

// ใช้เมื่อตั้ง HWLAB_SKIP_AUTH=1 ตอนพัฒนาในเครื่อง
const DEV_MEMBER: Member = { studentId: "00000000", email: "dev@kmitl.ac.th", nickname: "ทดสอบ", year: "3", personSlug: null, role: "committee" };

export const getMember = cache(async (): Promise<Member | null> => {
  if (skipAuth) return DEV_MEMBER;
  if (!hasSupabase) return null;
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.toLowerCase();
  if (!email || !email.endsWith(MEMBER_EMAIL_DOMAIN)) return null;
  const { data } = await supabase.from("members").select("student_id, email, nickname, year, person_slug, role").eq("email", email).maybeSingle();
  if (!data) return null;
  return {
    studentId: data.student_id,
    email: data.email,
    nickname: data.nickname,
    year: data.year,
    personSlug: data.person_slug,
    role: data.role === "committee" ? "committee" : "member",
  };
});
