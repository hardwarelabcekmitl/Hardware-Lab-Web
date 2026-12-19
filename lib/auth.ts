import { cache } from "react";
import { MEMBER_EMAIL_DOMAIN, hasSupabase, skipAuth } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleMember } from "@/lib/dev-sample";
import { ALL, can, cleanPerms } from "@/lib/permissions";
import { MOCKUP_LEAD_TRACK, mockupView } from "@/lib/sample-mode";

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
  personId: string | null; // people.id ของการ์ดเป็นข้อความ ถ้ามี (0015)
  leadTracks: string[]; // สายที่เป็นหัวหน้าสาย: ตรวจผลงานและแก้แผนที่ของสายนั้นได้ (0012)
  perms: string[]; // สิทธิ์จาก role (0020, 0023) กรรมการได้ "all" เช็กด้วย can() หรือ isCommittee()
  roomAccess: boolean; // มีสิทธิ์เข้าห้อง 503: ยืนยันการยืม รับคืน และบันทึกให้ผู้ที่ไม่ใช่สมาชิกได้ (0027) กรรมการมีเสมอ
  loanBlocked: boolean; // ถูกระงับสิทธิ์ยืมอุปกรณ์ (0027)
};

// อยู่ใน role กรรมการ (สิทธิ์ all) ใช้กับงานที่ยังไม่มีสิทธิ์แยกของตัวเอง งานที่มีสิทธิ์แยกแล้วให้ใช้ can()
export const isCommittee = (
  m: { perms: readonly string[] } | null | undefined,
) => Boolean(m?.perms.includes(ALL));

// ตรวจผลงานของเรื่องนี้ได้ไหม กฎเดียวกับฟังก์ชัน can_review ในฐานข้อมูล
export const canReview = (m: Member | null, target: string) =>
  Boolean(m) &&
  (can(m!.perms, "reviews.all") ||
    (target.startsWith("track:") &&
      m!.leadTracks.includes(target.split(":")[1])));
export const isReviewer = (m: Member | null) =>
  Boolean(m) && (can(m!.perms, "reviews.all") || m!.leadTracks.length > 0);

export const getMember = cache(async (): Promise<Member | null> => {
  // โหมดตัวอย่างในเครื่อง (ดู lib/dev-sample.ts)
  if (skipAuth) return sampleMember();
  if (!hasSupabase) return null;
  const supabase = await createSupabaseServer();
  // getClaims ตรวจลายเซ็นของ token ในเครื่อง ไม่ต้องถาม Supabase ทุกหน้า (getUser ต้องถามทุกครั้ง จึงช้ากว่า)
  const { data } = await supabase.auth.getClaims();
  const claim = data?.claims?.email;
  const email = typeof claim === "string" ? claim.toLowerCase() : undefined;
  if (!email || !email.endsWith(MEMBER_EMAIL_DOMAIN)) return null;
  const { data: row } = await supabase
    .from("members")
    // select("*") เพราะช่อง lead_tracks มาใน 0012 ถ้าระบุชื่อช่องที่ยังไม่มี จะอ่านไม่ได้และทุกคนล็อกอินไม่ได้
    .select("*")
    .eq("email", email)
    .maybeSingle();
  if (!row) return null;
  // Mockup เปิดอยู่: บทบาทเป็นไปตามมุมที่เลือก ไม่ใช่บทบาทจริง ข้อมูลที่เห็นเป็นข้อมูลสมมติและบันทึกไม่ได้ (lib/sample-mode.ts)
  const view = await mockupView();
  // สิทธิ์ทั้งหมดมาจาก role (my_perms) ถ้าฐานข้อมูลยังไม่มีฟังก์ชันนี้ (ก่อน 0020) ใช้ members.role แบบเดิม
  const res = await supabase.rpc("my_perms");
  const perms = res.error
    ? row.role === "committee"
      ? [ALL]
      : []
    : cleanPerms(res.data);
  const real: Pick<Member, "leadTracks" | "perms"> = {
    leadTracks: Array.isArray(row.lead_tracks) ? row.lead_tracks : [],
    perms,
  };
  const shown = view
    ? {
        leadTracks: view === "lead" ? [MOCKUP_LEAD_TRACK] : [],
        perms: view === "committee" ? [ALL] : [],
      }
    : real;
  return {
    userId: typeof data?.claims?.sub === "string" ? data.claims.sub : "",
    studentId: row.student_id,
    email: row.email,
    nickname: row.nickname,
    year: row.year,
    personId: row.person_id == null ? null : String(row.person_id),
    ...shown,
    // ช่องนี้มาจาก 0027 ถ้ายังไม่มี ถือว่ามีสิทธิ์
    roomAccess: row.room_access !== false || shown.perms.includes(ALL),
    loanBlocked: row.loan_blocked === true,
  };
});
