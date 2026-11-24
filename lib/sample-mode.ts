import { cookies } from "next/headers";
import { cache } from "react";
import { skipAuth } from "@/lib/supabase/env";

// โหมดข้อมูลสมมติ มีสองทางเข้า ใช้ข้อมูลชุดเดียวกันจาก lib/dev-sample.ts
// 1. ในเครื่อง: HWLAB_SKIP_AUTH=1 เข้าได้โดยไม่ล็อกอิน (ไม่มีผลบนเว็บจริง)
// 2. Mockup บนเว็บจริง: สมาชิกที่ล็อกอินแล้วเปิดที่หน้า /mockup เว็บตั้งคุกกี้ไว้ 2 ชั่วโมง
//    ใช้ให้กรรมการดูว่าเว็บหน้าตาเป็นอย่างไรเมื่อมีข้อมูล โดยไม่ต้องใส่ข้อมูลปลอมลงฐานข้อมูลจริง
//
// ตอนโหมดนี้เปิด
// - ตัวอ่านข้อมูลของหน้าหลังล็อกอินคืนข้อมูลสมมติ (ทุกตัวใน lib/ ที่เรียก sampleOn)
// - getMember() เปลี่ยนบทบาทตามมุมที่เลือก (สมาชิก หัวหน้าสาย กรรมการ) เพื่อให้ดูหน้าของกรรมการได้
// - ทุก server action ที่เขียนข้อมูลต้องปฏิเสธด้วย mockupBlock() เป็นบรรทัดแรก
//   เพราะรหัสของข้อมูลสมมติอาจตรงกับของจริง และบทบาทในโหมดนี้ไม่ใช่บทบาทจริง
// - ถ้ามีตัวอ่านที่ลืมเช็ก sampleOn ฐานข้อมูลยังใช้สิทธิ์จริงของคนที่ล็อกอิน (RLS) จึงไม่เห็นข้อมูลเกินสิทธิ์
// คุกกี้นี้ไม่ใช่สิทธิ์ ใครตั้งเองก็ได้แค่เห็นข้อมูลสมมติ จึงไม่ต้องเป็น httpOnly (lib/upload.ts อ่านเพื่อกันการอัปโหลดรูป)
export const MOCKUP_COOKIE = "hwlab-mockup";
export const MOCKUP_HOURS = 2;
export const MOCKUP_VIEWS = ["member", "lead", "committee"] as const;
export type MockupView = (typeof MOCKUP_VIEWS)[number];
export const MOCKUP_VIEW_LABEL: Record<MockupView, string> = {
  member: "สมาชิก",
  lead: "หัวหน้าสาย",
  committee: "กรรมการ",
};
// สายที่ "ฉัน" เป็นหัวหน้าในมุมหัวหน้าสาย
export const MOCKUP_LEAD_TRACK = "embedded";

// มุมที่เลือกไว้ในคุกกี้ ไม่มี = ไม่ได้เปิด Mockup
export const mockupView = cache(async (): Promise<MockupView | null> => {
  const v = (await cookies()).get(MOCKUP_COOKIE)?.value;
  return MOCKUP_VIEWS.find((x) => x === v) ?? null;
});

export const sampleOn = cache(
  async (): Promise<boolean> => skipAuth || (await mockupView()) !== null,
);

export const MOCKUP_ERROR =
  "กำลังเปิด Mockup อยู่ ข้อมูลในหน้าเป็นข้อมูลสมมติจึงบันทึกไม่ได้ ออกจาก Mockup ก่อน";

// เรียกเป็นบรรทัดแรกของทุก server action ที่เขียนข้อมูล
export async function mockupBlock(): Promise<{ error: string } | null> {
  return (await sampleOn()) ? { error: MOCKUP_ERROR } : null;
}
