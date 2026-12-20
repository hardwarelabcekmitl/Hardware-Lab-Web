"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// หน้าที่ขึ้นเมื่อหน้าหลังล็อกอินทำงานพลาดจนแสดงไม่ได้ ให้ลองใหม่ และพาไปแจ้งปัญหาพร้อมบอกว่าเป็นหน้าไหน
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="stack stack--full">
      <section className="card">
        <h1>หน้านี้เปิดไม่ได้</h1>
        <p className="lede">
          เกิดข้อผิดพลาดระหว่างโหลดหน้า ลองใหม่อีกครั้ง ถ้ายังเปิดไม่ได้
          แจ้งปัญหาให้กรรมการแล็บทราบ
        </p>
        <div className="rep__acts rep__acts--start">
          <button className="btn btn--primary" type="button" onClick={reset}>
            ลองใหม่
          </button>
          <Link
            className="btn"
            href={`/report?from=${encodeURIComponent(pathname ?? "")}`}
          >
            แจ้งปัญหา
          </Link>
        </div>
      </section>
    </div>
  );
}
