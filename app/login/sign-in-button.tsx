"use client";

import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/browser";

// ปุ่มเริ่มล็อกอินด้วย Google พาไปหน้าเลือกบัญชี แล้ว Google ส่งกลับมาที่ /auth/callback
// hd เป็นแค่คำใบ้ให้ Google แสดงบัญชี kmitl.ac.th ก่อน การตรวจจริงอยู่ฝั่งเซิร์ฟเวอร์ใน /auth/callback
export function SignInButton() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const signIn = async () => {
    setBusy(true);
    setFailed(false);
    const { error } = await createSupabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { hd: "kmitl.ac.th", prompt: "select_account" },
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
        onClick={signIn}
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
    </>
  );
}
