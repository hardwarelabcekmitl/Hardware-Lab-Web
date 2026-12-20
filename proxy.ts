import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  SUPABASE_KEY,
  SUPABASE_URL,
  hasSupabase,
  skipAuth,
} from "@/lib/supabase/env";

// ทำงานก่อนทุกคำขอไปหน้าหลังล็อกอิน (Next.js 16 เรียกไฟล์นี้ว่า proxy เดิมชื่อ middleware)
// หน้าที่: ต่ออายุคุกกี้ล็อกอิน และส่งคนที่ยังไม่ล็อกอินไปหน้า /login
// การตรวจว่าเป็นสมาชิกจริงทำอีกชั้นใน app/(app)/layout.tsx ผ่าน lib/auth.ts
export async function proxy(request: NextRequest) {
  if (skipAuth) return NextResponse.next();
  const toLogin = () => NextResponse.redirect(new URL("/login", request.url));
  if (!hasSupabase) return toLogin();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL!, SUPABASE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  // getClaims ต่ออายุ token เมื่อหมดอายุ และตรวจลายเซ็นในเครื่อง จึงไม่มีการเรียกเครือข่ายในกรณีปกติ
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? response : toLogin();
}

// หน้าสาธารณะ ( / , /activities , /people , /login ) ไม่ผ่านไฟล์นี้ จึงยังเร็วเท่าเดิม
export const config = {
  matcher: [
    "/home/:path*",
    "/members/:path*",
    "/basics/:path*",
    "/tracks/:path*",
    "/sessions/:path*",
    "/courses/:path*",
    "/grades/:path*",
    "/years/:path*",
    "/dashboard/:path*",
    "/calendar/:path*",
    "/projects/:path*",
    "/showcase/:path*",
    "/manage/:path*",
    "/mockup/:path*",
    "/guides/:path*",
    "/skills/:path*",
    "/features/:path*",
    "/report/:path*",
    "/inventory/:path*",
  ],
};
