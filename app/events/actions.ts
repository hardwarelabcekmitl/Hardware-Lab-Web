"use server";

import type { Answer } from "@/lib/open-event-format";
import { mockupBlock } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// ส่งใบสมัครจากหน้าสาธารณะ /events/<slug> ผู้สมัครไม่ต้องเข้าสู่ระบบ
// ไฟล์แนบถูกอัปโหลดจากเบราว์เซอร์ก่อน (lib/upload.ts) แล้วส่งเฉพาะ path มาที่นี่
// ฟังก์ชัน submit_event_response ในฐานข้อมูลตรวจทุกช่อง (ช่องที่จำเป็น ความยาว ตัวเลือก ไฟล์มีอยู่จริง) จึงไม่ตรวจซ้ำที่นี่
export type SubmitResult = {
  ok?: true;
  error?: string;
  field?: string;
  signin?: boolean; // ต้องเข้าสู่ระบบด้วยบัญชี KMITL ใหม่
};

export async function submitApplication(
  eventId: string,
  answers: Record<string, Answer>,
  trap: string,
): Promise<SubmitResult> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  // ช่องที่คนมองไม่เห็น ถ้ามีค่าแปลว่าเป็นบอทกรอก ตอบเหมือนสำเร็จเพื่อไม่ให้บอทรู้
  if (trap) return { ok: true };
  if (!hasSupabase || !/^[0-9a-f-]{36}$/.test(eventId))
    return { error: "ส่งใบสมัครไม่สำเร็จ ลองใหม่อีกครั้ง" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("submit_event_response", {
    p_event: eventId,
    p_answers: answers,
  });
  if (error) {
    const hint = error.hint ?? "";
    // ข้อความจากฐานข้อมูลเขียนเป็นภาษาไทยสำหรับผู้สมัครแล้ว
    if (["closed", "full", "signin", "duplicate"].includes(hint) || hint.startsWith("required:") || hint.startsWith("invalid"))
      return {
        error: error.message,
        field: hint.split(":")[1],
        signin: hint === "signin" || undefined,
      };
    if (error.code === "P0002") return { error: "ไม่พบอีเวนต์นี้" };
    console.warn("[apply]", error.message);
    return { error: "ส่งใบสมัครไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
  return { ok: true };
}
