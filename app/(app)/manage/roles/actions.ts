"use server";

import { revalidatePath } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { PERMS } from "@/lib/permissions";
import { COMMITTEE_ROLE, MEMBER_ROLE, ROLE_KEY_RE, ROLE_LIMIT, newRoleKey } from "@/lib/role-format";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// สร้าง แก้ ลบ role และเพิ่มหรือนำสมาชิกออกจาก role เฉพาะกรรมการ กฎของตารางใน 0020 ตรวจซ้ำอีกชั้น
const MIGRATION = "0020 ถึง 0023";
type Result = { error?: string; key?: string };

async function guard(): Promise<Result | null> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const me = await getMember();
  if (!isCommittee(me)) return { error: "เฉพาะกรรมการแล็บ" };
  return null;
}
// สิทธิ์เปลี่ยนแล้ว เมนูของทุกหน้าต้องคำนวณใหม่
const refresh = () => revalidatePath("/", "layout");

export type RoleInput = {
  key?: string; // ไม่มี = สร้างใหม่
  name: string;
  description: string;
  perms: string[];
};

export async function saveRole(input: RoleInput): Promise<Result> {
  const stop = await guard();
  if (stop) return stop;
  const name = String(input.name ?? "").trim().slice(0, ROLE_LIMIT.name);
  const description = String(input.description ?? "").trim().slice(0, ROLE_LIMIT.description);
  const perms = [...new Set((input.perms ?? []).filter((p) => p in PERMS))];
  if (!name) return { error: "ใส่ชื่อ role ก่อน" };
  const supabase = await createSupabaseServer();
  if (input.key) {
    if (!ROLE_KEY_RE.test(input.key)) return { error: "ไม่พบ role นี้" };
    // role กรรมการมีทุกสิทธิ์เสมอ แก้ได้เฉพาะชื่อและคำอธิบาย (constraint ใน 0023 บังคับอีกชั้น)
    const { error } = await supabase
      .from("roles")
      .update(input.key === COMMITTEE_ROLE ? { name, description } : { name, description, perms })
      .eq("key", input.key);
    if (error) return { error: dbMessage("บันทึก role ไม่สำเร็จ", error, MIGRATION, true) };
    refresh();
    return { key: input.key };
  }
  const key = newRoleKey();
  const { error } = await supabase.from("roles").insert({ key, name, description, perms });
  if (error) return { error: dbMessage("สร้าง role ไม่สำเร็จ", error, MIGRATION, true) };
  refresh();
  return { key };
}

export async function deleteRole(key: string): Promise<Result> {
  const stop = await guard();
  if (stop) return stop;
  if (!ROLE_KEY_RE.test(key)) return { error: "ไม่พบ role นี้" };
  if (key === COMMITTEE_ROLE || key === MEMBER_ROLE) return { error: "role พื้นฐานลบไม่ได้" };
  const supabase = await createSupabaseServer();
  // สมาชิกใน role ถูกนำออกด้วย (on delete cascade)
  const { error } = await supabase.from("roles").delete().eq("key", key);
  if (error) return { error: dbMessage("ลบ role ไม่สำเร็จ", error, MIGRATION, true) };
  refresh();
  return {};
}

export async function setRoleMember(
  key: string,
  personId: string,
  add: boolean,
): Promise<Result> {
  const stop = await guard();
  if (stop) return stop;
  if (!ROLE_KEY_RE.test(key) || !/^\d{1,12}$/.test(personId))
    return { error: "ข้อมูลไม่ถูกต้อง" };
  if (key === MEMBER_ROLE) return { error: "สมาชิกทุกคนอยู่ใน role สมาชิกอัตโนมัติ" };
  if (!add && key === COMMITTEE_ROLE && personId === (await getMember())?.personId)
    return { error: "นำตัวเองออกจากกรรมการไม่ได้ ให้กรรมการคนอื่นทำ" };
  const supabase = await createSupabaseServer();
  const { error } = add
    ? await supabase
        .from("member_roles")
        .upsert({ person_id: Number(personId), role_key: key }, { ignoreDuplicates: true })
    : await supabase
        .from("member_roles")
        .delete()
        .eq("role_key", key)
        .eq("person_id", Number(personId));
  if (error)
    return {
      // ข้อความจาก trigger ในฐานข้อมูลเขียนเป็นภาษาไทยแล้ว (เช่น ต้องมีกรรมการอย่างน้อยหนึ่งคน)
      error:
        error.code === "P0001"
          ? error.message
          : dbMessage(add ? "เพิ่มสมาชิกไม่สำเร็จ" : "นำสมาชิกออกไม่สำเร็จ", error, MIGRATION, true),
    };
  refresh();
  return {};
}
