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
      <div className="card signin__card">
        <Image
          className="signin__logo"
          src="/hwlab-logo.png"
          alt="โลโก้ HW LAB"
          width={112}
          height={112}
          priority
        />
        <div>
          <h1>Hardware Laboratory</h1>
          <p className="lede">
            <Thai>
              สำหรับสมาชิกแล็บ ดูทักษะของสมาชิกแต่ละคน และเรื่องที่แต่ละคนอยากเรียน
            </Thai>
          </p>
        </div>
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
          <p className="field__help">ใช้อีเมลของสถาบัน รหัสนักศึกษา@kmitl.ac.th</p>
        </div>
        <Link className="more-link more-link--center" href="/">
          กลับหน้าแรกของแล็บ
        </Link>
        <Link className="signin__fine" href="/privacy">
          ข้อมูลที่เว็บเก็บเมื่อเข้าสู่ระบบ
        </Link>
      </div>
    </main>
  );
}
