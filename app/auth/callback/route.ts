import { NextResponse, type NextRequest } from "next/server";
import { MEMBER_EMAIL_DOMAIN, hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// Google ส่งผู้ใช้กลับมาที่นี่หลังเลือกบัญชี ตรวจสองข้อก่อนให้เข้า:
// 1. อีเมลลงท้าย @kmitl.ac.th  2. มีแถวในตาราง members
// ไม่ผ่านข้อไหนจะถูกออกจากระบบทันที แล้วกลับไปหน้า /login พร้อมเหตุผล
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const back = (reason: "failed" | "domain" | "member") =>
    NextResponse.redirect(`${origin}/login?error=${reason}`);

  const code = searchParams.get("code");
  if (!code || !hasSupabase) return back("failed");

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return back("failed");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.toLowerCase() ?? "";
  if (!email.endsWith(MEMBER_EMAIL_DOMAIN)) {
    await supabase.auth.signOut();
    return back("domain");
  }
  const { data: member } = await supabase
    .from("members")
    .select("student_id")
    .eq("email", email)
    .maybeSingle();
  if (!member) {
    await supabase.auth.signOut();
    return back("member");
  }
  return NextResponse.redirect(`${origin}/home`);
}
