import { NextResponse } from "next/server";
import { can } from "@/lib/permissions";
import { getMember } from "@/lib/auth";
import { APPLICATION_PATH } from "@/lib/open-events";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// เปิดไฟล์ที่ผู้สมัครแนบ: ตรวจว่าเป็นกรรมการ แล้วส่งต่อไปลิงก์ชั่วคราวของ Supabase Storage (อายุ 10 นาที)
// /manage/events/file?p=<id ของอีเวนต์>/<uuid>.<นามสกุล> ใช้ทั้งในหน้าใบสมัครและในไฟล์ Excel
export async function GET(req: Request) {
  if (await sampleOn())
    return new Response("ตอนนี้เป็นโหมด Mockup เปิดไฟล์จริงไม่ได้", { status: 403 });
  const member = await getMember();
  if (!member) return NextResponse.redirect(new URL("/login", req.url));
  if (!can(member.perms, "events.manage"))
    return new Response("เปิดได้เฉพาะกรรมการ", { status: 403 });
  const path = new URL(req.url).searchParams.get("p") ?? "";
  if (!APPLICATION_PATH.test(path))
    return new Response("ไม่พบไฟล์นี้", { status: 404 });
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.storage
    .from("applications")
    .createSignedUrl(path, 600);
  if (error || !data) return new Response("ไม่พบไฟล์นี้", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
