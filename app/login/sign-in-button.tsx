"use client";

import { useState } from "react";

// ปุ่มเริ่มล็อกอินด้วย Google พาไป /auth/google แล้ว Google ส่งกลับมาที่ /auth/google/callback
// kmitl=1 ให้ Google แสดงเฉพาะบัญชี kmitl.ac.th การตรวจจริงอยู่ฝั่งเซิร์ฟเวอร์ใน callback
// ปุ่มรองไม่ส่ง สำหรับบัญชีที่ยกเว้นใน EXTRA_MEMBER_EMAILS (lib/supabase/env.ts) เช่น บัญชีกลางของแล็บ
export function SignInButton({ help }: { help: string }) {
  const [busy, setBusy] = useState(false);

  const signIn = (kmitl: boolean) => {
    setBusy(true);
    window.location.assign(kmitl ? "/auth/google?kmitl=1" : "/auth/google");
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
