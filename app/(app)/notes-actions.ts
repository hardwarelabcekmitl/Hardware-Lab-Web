"use server";

import { getMember } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { createSupabaseServer } from "@/lib/supabase/server";

// ส่งและลบข้อความในกระทู้ ชื่อคนเขียนถูกตั้งโดยฐานข้อมูล (trigger ใน 0008) ไม่ได้มาจากฟอร์ม
const TARGET =
  /^(course:\d{8}|basic:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}:[a-z0-9-]{1,40})$/;

export async function addNote(input: {
  target: string;
  body: string;
  parentId?: number | null;
}): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  if (!TARGET.test(input.target)) return { error: "ไม่รู้ว่าจะส่งไปเรื่องไหน" };
  const body = String(input.body ?? "").trim();
  if (!body) return { error: "พิมพ์ข้อความก่อน" };
  if (body.length > 2000) return { error: "ยาวเกิน 2000 ตัวอักษร" };
  const parent_id = Number.isInteger(input.parentId) ? input.parentId : null;

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("notes")
    .insert({ target: input.target, body, parent_id });
  return error
    ? { error: dbMessage("ส่งไม่สำเร็จ", error, "0008_courses_grades_notes.sql") }
    : {};
}

export async function deleteNote(id: number): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .select("id");
  if (error)
    return {
      error: dbMessage("ลบไม่สำเร็จ", error, "0008_courses_grades_notes.sql"),
    };
  return data?.length ? {} : { error: "ลบได้เฉพาะของตัวเอง" };
}
