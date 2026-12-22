"use client";

import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/browser";

// ปุ่มเริ่มล็อกอินด้วย Google พาไปหน้าเลือกบัญชี แล้ว Google ส่งกลับมาที่ /auth/callback
// hd ทำให้ Google แสดงเฉพาะบัญชี kmitl.ac.th และไม่ให้เลือกบัญชีอื่น การตรวจจริงอยู่ฝั่งเซิร์ฟเวอร์ใน /auth/callback
// ปุ่มรองไม่ส่ง hd สำหรับบัญชีที่ยกเว้นใน EXTRA_MEMBER_EMAILS (lib/supabase/env.ts) เช่น บัญชีกลางของแล็บ
export function SignInButton({ help }: { help: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const signIn = async (kmitl: boolean) => {
    setBusy(true);
    setFailed(false);
    const { error } = await createSupabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: kmitl
          ? { hd: "kmitl.ac.th", prompt: "select_account" }
          : { prompt: "select_account" },
      },
    });
    if (error) {
      setBusy(false);
      setFailed(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn--primary btn--block"
        onClick={() => signIn(true)}
        disabled={busy}
        data-state={busy ? "loading" : undefined}
      >
        เข้าสู่ระบบด้วยบัญชี KMITL
      </button>
      {failed ? (
        <p className="signin__error" role="alert">
          เปิดหน้าเข้าสู่ระบบของ Google ไม่ได้ ลองใหม่อีกครั้ง
        </p>
      ) : null}
      <p className="field__help">{help}</p>
      <button
        type="button"
        className="signin__other"
        onClick={() => signIn(false)}
        disabled={busy}
      >
        เข้าสู่ระบบด้วยบัญชีของแล็บ
      </button>
    </>
  );
}
