import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// ออกจากระบบ เรียกจากปุ่มในแถบบน (ฟอร์ม POST) แล้วกลับไปหน้าแรกของแล็บ
export async function POST(request: NextRequest) {
  if (hasSupabase) {
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
  }
  const res = NextResponse.redirect(new URL("/", request.url), { status: 303 });
  // ออกจากระบบแล้ว ออกจากโหมด Mockup ด้วย
  res.cookies.delete("hwlab-mockup");
  return res;
}
