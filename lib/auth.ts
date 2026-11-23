import { cache } from "react";
import { MEMBER_EMAIL_DOMAIN, hasSupabase, skipAuth } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// สมาชิกที่ล็อกอินอยู่ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// คนที่เข้าได้ต้องผ่านสองข้อ: ล็อกอินด้วย Google ที่อีเมลลงท้าย @kmitl.ac.th และมีแถวของตัวเองในตาราง members
// (ตาราง: supabase/migrations/0002_members_login.sql กฎของตารางให้แต่ละคนอ่านได้เฉพาะแถวของตัวเอง)
export type Member = {
  userId: string; // id ของบัญชีใน Supabase Auth ใช้เทียบเจ้าของความเห็น
  studentId: string;
  email: string;
  nickname: string;
  year: string; // '1' ถึง '4' หรือ 'grad'
  personSlug: string | null; // การ์ดในหน้าสาธารณะ /people/<slug> ถ้ามี
  role: "member" | "committee";
};

// ใช้เมื่อตั้ง HWLAB_SKIP_AUTH=1 ตอนพัฒนาในเครื่อง
const DEV_MEMBER: Member = {
  userId: "",
  studentId: "00000000",
  email: "dev@kmitl.ac.th",
  nickname: "ทดสอบ",
  year: "3",
  personSlug: null,
  role: "committee",
};

export const getMember = cache(async (): Promise<Member | null> => {
  if (skipAuth) return DEV_MEMBER;
  if (!hasSupabase) return null;
  const supabase = await createSupabaseServer();
  // getClaims ตรวจลายเซ็นของ token ในเครื่อง ไม่ต้องถาม Supabase ทุกหน้า (getUser ต้องถามทุกครั้ง จึงช้ากว่า)
  const { data } = await supabase.auth.getClaims();
  const claim = data?.claims?.email;
  const email = typeof claim === "string" ? claim.toLowerCase() : undefined;
  if (!email || !email.endsWith(MEMBER_EMAIL_DOMAIN)) return null;
  const { data: row } = await supabase
    .from("members")
    .select("student_id, email, nickname, year, person_slug, role")
    .eq("email", email)
    .maybeSingle();
  if (!row) return null;
  return {
    userId: typeof data?.claims?.sub === "string" ? data.claims.sub : "",
    studentId: row.student_id,
    email: row.email,
    nickname: row.nickname,
    year: row.year,
    personSlug: row.person_slug,
    role: row.role === "committee" ? "committee" : "member",
  };
});
