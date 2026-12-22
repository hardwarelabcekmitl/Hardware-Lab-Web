import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_COOKIE,
  GOOGLE_COOKIE_PATH,
  googleRedirectUri,
} from "@/lib/google-oauth";

// เริ่มเข้าสู่ระบบด้วย Google ?kmitl=1 ให้ Google แสดงเฉพาะบัญชี kmitl.ac.th (การตรวจจริงอยู่ใน callback)
// เปิดด้วยการเปลี่ยนหน้าเต็มเท่านั้น ห้ามใช้ <Link> เพราะ prefetch จะเขียนคุกกี้ทับ
export async function GET(request: NextRequest) {
  const { searchParams, origin, protocol } = new URL(request.url);
  if (!GOOGLE_CLIENT_ID)
    return NextResponse.redirect(`${origin}/login?error=failed`);

  const random = () => randomBytes(32).toString("base64url");
  const [state, nonce, verifier] = [random(), random(), random()];
  const sha256 = (v: string) => createHash("sha256").update(v);

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
    // Supabase เทียบ SHA-256 (hex) ของ nonce ดิบกับค่าใน ID token
    nonce: sha256(nonce).digest("hex"),
    code_challenge: sha256(verifier).digest("base64url"),
    code_challenge_method: "S256",
    ...(searchParams.get("kmitl") === "1" ? { hd: "kmitl.ac.th" } : {}),
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set(GOOGLE_COOKIE, `${state}.${nonce}.${verifier}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: protocol === "https:",
    path: GOOGLE_COOKIE_PATH,
    maxAge: 600,
  });
  return res;
}
