"use server";

import { can } from "@/lib/permissions";
import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { getMember } from "@/lib/auth";
import { cleanMap, cleanSkills, cleanYears } from "@/lib/catalog";
import { CATALOG_TAG } from "@/lib/catalog-server";
import { courseByCode } from "@/lib/courses";
import { ALL_TRACKS } from "@/lib/derive";
import { dbMessage } from "@/lib/db-error";
import { createSupabaseServer } from "@/lib/supabase/server";

// บันทึกรายการที่แก้จากหน้าเว็บ ลงตาราง lab_config (0012)
// key: 'skills' รายการทักษะ, 'years' แนวทางรายปี, 'map:<รหัสสาย>' แผนที่ของสาย
// กรรมการแก้ได้ทุกอย่าง หัวหน้าสายแก้ได้เฉพาะแผนที่ของสายที่ดูแล (กฎของตารางบังคับอีกชั้น)
const MIGRATION = "0012_catalog_roles_calendar_projects.sql";
type Result = { error?: string };

async function allowed(key: string) {
  const member = await getMember();
  if (!member) return false;
  if (can(member.perms, "catalog.edit")) return true;
  return key.startsWith("map:") && member.leadTracks.includes(key.slice(4));
}
function refresh() {
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
}

export async function saveConfig(key: string, value: unknown): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await allowed(key))) return { error: "ไม่มีสิทธิ์แก้รายการนี้" };
  let clean;
  if (key === "skills") clean = cleanSkills(value);
  else if (key === "years") clean = cleanYears(value);
  else if (
    key.startsWith("map:") &&
    ALL_TRACKS.some((t) => t.id === key.slice(4))
  )
    clean = cleanMap(value);
  else return { error: "ไม่พบรายการนี้" };
  if ("error" in clean) return { error: clean.error };
  if (key === "skills") {
    const unknown = cleanSkills(value);
    const bad =
      "ok" in unknown
        ? unknown.ok
            .flatMap((s) => s.courses ?? [])
            .filter((c) => !courseByCode(c))
        : [];
    if (bad.length)
      return {
        error: `ไม่พบรหัสวิชา ${[...new Set(bad)].join(", ")} ในหลักสูตรของภาค ตรวจรหัสที่หน้าวิชา`,
      };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("lab_config")
    .upsert({ key, value: clean.ok });
  if (error) return { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION, true) };
  refresh();
  return {};
}

// กลับไปใช้ค่าตั้งต้นในโค้ด
export async function resetConfig(key: string): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await allowed(key))) return { error: "ไม่มีสิทธิ์แก้รายการนี้" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("lab_config").delete().eq("key", key);
  if (error) return { error: dbMessage("รีเซ็ตไม่สำเร็จ", error, MIGRATION, true) };
  refresh();
  return {};
}
