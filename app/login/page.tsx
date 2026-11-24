import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Thai } from "@/components/thai";
import { getMember } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/env";
import { SignInButton } from "./sign-in-button";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

// เหตุผลที่ /auth/callback ส่งกลับมาเมื่อเข้าไม่ได้
const ERRORS: Record<string, string> = {
  domain: "ใช้ได้เฉพาะบัญชี @kmitl.ac.th เลือกบัญชีของสถาบันแล้วลองอีกครั้ง",
  member: "บัญชีนี้ยังไม่อยู่ในรายชื่อสมาชิกแล็บ ติดต่อกรรมการให้เพิ่มรหัสนักศึกษา",
  failed: "เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง",
};

// หน้าเข้าสู่ระบบของสมาชิก ล็อกอินด้วย Google เฉพาะบัญชี @kmitl.ac.th ที่อยู่ในตาราง members
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getMember()) redirect("/home");
  const { error } = await searchParams;
  const message = error ? (ERRORS[error] ?? ERRORS.failed) : null;

  return (
    <main className="signin">
      {/* การ์ดนี้มีแค่สิ่งที่ต้องใช้ตอนเข้าสู่ระบบ: โลโก้ ชื่อ ปุ่มเดียว บรรทัดบอกว่าใช้บัญชีไหน และลิงก์กลับหน้าแรก (Pentor ขอให้ตัดข้อความ และไม่ใส่ลิงก์ความเป็นส่วนตัวที่นี่ 25 พ.ย. 2569) */}
      <div className="card signin__card">
        <Image
          className="signin__logo"
          src="/hwlab-logo.png"
          alt="โลโก้ HW LAB"
          width={112}
          height={112}
          priority
        />
        <h1>Hardware Laboratory</h1>
        <div className="signin__act">
          {message ? (
            <p className="signin__error" role="alert">
              <Thai>{message}</Thai>
            </p>
          ) : null}
          {hasSupabase ? (
            <SignInButton />
          ) : (
            <p className="signin__error">ยังไม่ได้ตั้งค่าการเข้าสู่ระบบ</p>
          )}
          <p className="field__help">สำหรับสมาชิกแล็บ ใช้อีเมล @kmitl.ac.th</p>
        </div>
        <Link className="signin__back" href="/">
          กลับหน้าแรกของแล็บ
        </Link>
      </div>
    </main>
  );
}
