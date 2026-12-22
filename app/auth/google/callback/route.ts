import { NextResponse, type NextRequest } from "next/server";
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_COOKIE,
  GOOGLE_COOKIE_PATH,
  googleRedirectUri,
} from "@/lib/google-oauth";
import { APPLY_COOKIE, isEventPath } from "@/lib/open-event-format";
import { MEMBER_EMAIL_DOMAIN, hasSupabase, isMemberEmail } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// Google ส่งผู้ใช้กลับมาที่นี่หลังเลือกบัญชี ตรวจสองข้อก่อนให้เข้า:
// 1. อีเมลลงท้าย @kmitl.ac.th หรืออยู่ใน EXTRA_MEMBER_EMAILS  2. มีแถวในตาราง members
// ไม่ผ่านข้อไหนจะถูกออกจากระบบทันที แล้วกลับไปหน้า /login พร้อมเหตุผล
//
// ผู้สมัครอีเวนต์ที่รับเฉพาะนักศึกษา KMITL (components/apply-form.tsx) เข้าทางนี้ด้วย ฟอร์มตั้งคุกกี้ APPLY_COOKIE ไว้ก่อนพาไป Google
// ทางนี้ตรวจเฉพาะอีเมล @kmitl.ac.th ไม่ต้องอยู่ในตาราง members แล้วกลับไปหน้าอีเวนต์เดิม
// บัญชีที่ไม่ใช่สมาชิกเข้าหน้าหลังล็อกอินไม่ได้ (app/(app)/layout.tsx) และกฎของตารางไม่ให้อ่านข้อมูลของแล็บ
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const applyTo = request.cookies.get(APPLY_COOKIE)?.value ?? "";
  const applying = isEventPath(applyTo);
  const finish = (res: NextResponse) => {
    if (request.cookies.has(APPLY_COOKIE)) res.cookies.delete(APPLY_COOKIE);
    res.cookies.delete({ name: GOOGLE_COOKIE, path: GOOGLE_COOKIE_PATH });
    return res;
  };
  const back = (reason: "failed" | "domain" | "member") =>
    finish(
      NextResponse.redirect(
        applying
          ? `${origin}${applyTo}?signin=${reason}#apply-h`
          : `${origin}/login?error=${reason}`,
      ),
    );

  const code = searchParams.get("code");
  const [state, nonce, verifier] = (
    request.cookies.get(GOOGLE_COOKIE)?.value ?? ""
  ).split(".");
  // state ต้องตรงกับคุกกี้ กันคนอื่นส่งลิงก์มาให้เข้าสู่ระบบเป็นบัญชีของเขา
  if (!code || !state || !verifier || searchParams.get("state") !== state)
    return back("failed");
  if (!hasSupabase || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET)
    return back("failed");

  const token = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: googleRedirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  if (!token?.id_token) return back("failed");

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: token.id_token,
    access_token: token.access_token,
    nonce,
  });
  if (error) return back("failed");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.toLowerCase() ?? "";
  // ผู้สมัครอีเวนต์ต้องเป็น @kmitl.ac.th เท่านั้น ข้อยกเว้นใช้กับการเข้าหน้าสมาชิก
  if (applying ? !email.endsWith(MEMBER_EMAIL_DOMAIN) : !isMemberEmail(email)) {
    await supabase.auth.signOut();
    return back("domain");
  }
  if (applying) return finish(NextResponse.redirect(`${origin}${applyTo}#apply-h`));
  const { data: member } = await supabase
    .from("members")
    .select("student_id")
    .eq("email", email)
    .maybeSingle();
  if (!member) {
    await supabase.auth.signOut();
    return back("member");
  }
  return finish(NextResponse.redirect(`${origin}/home`));
}
