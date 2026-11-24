"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import {
  MOCKUP_COOKIE,
  MOCKUP_HOURS,
  MOCKUP_VIEWS,
  type MockupView,
} from "@/lib/sample-mode";

// เปิด เปลี่ยนมุม หรือออกจาก Mockup (lib/sample-mode.ts) ไม่เขียนอะไรลงฐานข้อมูล ตั้งแค่คุกกี้ของเบราว์เซอร์นี้
// ไฟล์นี้เป็น server action เดียวที่ไม่เรียก mockupBlock เพราะต้องทำงานได้ตอน Mockup เปิดอยู่
export async function setMockup(
  view: MockupView | null,
): Promise<{ error?: string }> {
  if (!(await getMember())) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const jar = await cookies();
  if (view === null) jar.delete(MOCKUP_COOKIE);
  else if (MOCKUP_VIEWS.includes(view))
    jar.set(MOCKUP_COOKIE, view, {
      maxAge: MOCKUP_HOURS * 3600,
      sameSite: "lax",
      path: "/",
    });
  else return { error: "เลือกมุมที่จะดู" };
  // ทุกหน้าหลังล็อกอินต้องอ่านข้อมูลใหม่ตามโหมด
  revalidatePath("/", "layout");
  return {};
}
