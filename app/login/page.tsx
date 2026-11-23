import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

// หน้าเข้าสู่ระบบของสมาชิก ยังไม่ได้ต่อ Google login ปุ่มพาไปหน้าแรกเลย (ดู AGENTS.md หัวข้อ Supabase)
export default function LoginPage() {
  return (
    <main className="signin">
      <div className="card signin__card">
        <Image className="signin__logo" src="/hwlab-logo.png" alt="โลโก้ HW LAB" width={112} height={112} priority />
        <div>
          <h1>Hardware Laboratory</h1>
          <p className="lede">ดูว่าใครในแล็บทำอะไรเป็น และใครอยากเรียนอะไร</p>
        </div>
        <div className="signin__act">
          <Link className="btn btn--primary btn--block" href="/home">
            เข้าสู่ระบบด้วยบัญชี KMITL
          </Link>
          <p className="field__help">เฉพาะสมาชิกแล็บ ใช้อีเมล @kmitl.ac.th</p>
        </div>
        <span className="tag">ต้นแบบ ข้อมูลตัวอย่าง</span>
        <Link className="more-link more-link--center" href="/">
          กลับหน้าแนะนำแล็บ
        </Link>
      </div>
    </main>
  );
}
