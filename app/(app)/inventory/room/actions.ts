"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dbMessage } from "@/lib/db-error";
import { cleanRoom, type RoomDoc } from "@/lib/room-format";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// ผู้ที่มีสิทธิ์ inventory.manage บันทึกผังห้อง 503 ทั้งเอกสาร (ผังปัจจุบันและแผนใหม่) ลงตาราง lab_settings ที่ key 'room503' (0027)
const MIGRATION = "0027_inventory_loans.sql";

export async function saveRoom(doc: RoomDoc): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "inventory.manage"))
    return { error: "ทำได้เฉพาะกรรมการ และสมาชิกที่มีสิทธิ์จัดการทะเบียนอุปกรณ์" };
  // ตรวจรูปแบบซ้ำที่เซิร์ฟเวอร์ ค่าที่ส่งมาจากหน้าเว็บเชื่อไม่ได้
  const value = cleanRoom(doc);
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("lab_settings").upsert(
    {
      key: "room503",
      value,
      updated_by: member.personId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  if (error) {
    // 23514 = ผิดเงื่อนไขของตาราง: ยังไม่ได้รัน 0016 ที่เปิดให้ใช้ key นี้
    if (error.code === "23514")
      return {
        error: `ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน ${MIGRATION} ใน Supabase ก่อน`,
      };
    return { error: dbMessage("บันทึกผังไม่สำเร็จ", error, MIGRATION, true) };
  }
  revalidatePath("/inventory", "layout");
  return {};
}
