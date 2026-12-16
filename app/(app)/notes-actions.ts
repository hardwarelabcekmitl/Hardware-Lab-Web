"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { ANNOUNCE } from "@/lib/notes";
import { createSupabaseServer } from "@/lib/supabase/server";

// ส่งและลบข้อความในกระทู้ ชื่อคนเขียนถูกตั้งโดยฐานข้อมูล (trigger ใน 0008) ไม่ได้มาจากฟอร์ม
// lab:announce = ประกาศของกรรมการบนหน้าแรก ตั้งได้เฉพาะกรรมการ ทุกคนตอบในเธรดได้ (กฎใน 0011)
// project:<id> = ห้องคุยของงาน (0012)
const TARGET =
  /^(course:\d{8}|basic:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}:[a-z0-9-]{1,40}|lab:announce|project:\d{1,9}|guide:\d{1,9})$/;

export async function addNote(input: {
  target: string;
  body: string;
  parentId?: number | null;
}): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  if (!TARGET.test(input.target)) return { error: "ไม่พบเรื่องที่จะส่งข้อความ" };
  const body = String(input.body ?? "").trim();
  if (!body) return { error: "พิมพ์ข้อความก่อน" };
  if (body.length > 2000) return { error: "ยาวเกิน 2000 ตัวอักษร" };
  const parent_id = Number.isInteger(input.parentId) ? input.parentId : null;
  if (
    input.target === ANNOUNCE &&
    parent_id === null &&
    !isCommittee(member)
  )
    return { error: "ตั้งประกาศได้เฉพาะกรรมการ" };

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("notes")
    .insert({ target: input.target, body, parent_id });
  return error
    ? { error: dbMessage("ส่งไม่สำเร็จ", error, "0008_courses_grades_notes.sql") }
    : {};
}

export async function deleteNote(id: number): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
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
