"use server";

import { getMember, isCommittee, type Member } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import {
  cleanLab,
  cleanLabName,
  cleanLabPatch,
  type LabItems,
  type LabLayout,
  type LabPatch,
} from "@/lib/lab-format";
import { getLabLayouts } from "@/lib/lab";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// ผังห้องปฏิบัติการแก้ได้เฉพาะกรรมการและบัญชีของแล็บ (อยู่ใน role กรรมการ) กฎของตาราง lab_layouts เช็กซ้ำ
const MIGRATION = "0033_lab_layouts.sql";
const ONLY = "จัดผังได้เฉพาะกรรมการและบัญชีของแล็บ";
type Result = { error?: string };

async function gate(): Promise<
  { error: string; member?: undefined } | { error?: undefined; member: Member }
> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  return member && isCommittee(member) ? { member } : { error: ONLY };
}
const fail = (
  prefix: string,
  error: { code?: string; message: string } | null,
): Result => (error ? { error: dbMessage(prefix, error, MIGRATION, true) } : {});

// ดึงผังล่าสุดซ้ำเป็นระยะ ให้กรรมการที่เปิดพร้อมกันเห็นงานของกันและกัน
export async function pullLayouts(): Promise<
  Result & { layouts?: LabLayout[] }
> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const { layouts, error } = await getLabLayouts(true);
  return error ? fail("โหลดผังไม่สำเร็จ", error) : { layouts };
}

export async function createLayout(
  name: string,
  items: LabItems,
): Promise<Result & { id?: string }> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const clean = cleanLabName(name);
  if (!clean) return { error: "ใส่ชื่อผังก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("lab_layouts")
    .insert({
      name: clean,
      items: cleanLab(items),
      updated_by: g.member.personId,
    })
    .select("id")
    .single();
  return error ? fail("บันทึกผังไม่สำเร็จ", error) : { id: String(data.id) };
}

export async function patchLayout(
  id: string,
  patch: LabPatch,
): Promise<Result> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("lab_layout_patch", {
    p_id: id,
    p_items: cleanLabPatch(patch),
  });
  return fail("บันทึกผังไม่สำเร็จ", error);
}

export async function renameLayout(id: string, name: string): Promise<Result> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const clean = cleanLabName(name);
  if (!clean) return { error: "ใส่ชื่อผังก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("lab_layouts")
    .update({ name: clean })
    .eq("id", id);
  return fail("เปลี่ยนชื่อไม่สำเร็จ", error);
}

export async function deleteLayout(id: string): Promise<Result> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const supabase = await createSupabaseServer();
  // กฎของตารางไม่ให้ลบผังปัจจุบัน แถวที่ลบไม่ได้จะไม่คืนกลับมา โดยไม่มี error
  const { data, error } = await supabase
    .from("lab_layouts")
    .delete()
    .eq("id", id)
    .select("id");
  if (!error && !data.length)
    return { error: "ลบไม่ได้ ผังนี้ถูกลบไปแล้วหรือเป็นผังปัจจุบัน" };
  return fail("ลบผังไม่สำเร็จ", error);
}

export async function setCurrentLayout(id: string): Promise<Result> {
  const g = await gate();
  if (g.error !== undefined) return { error: g.error };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("lab_layout_set_current", { p_id: id });
  return fail("ตั้งเป็นผังปัจจุบันไม่สำเร็จ", error);
}
