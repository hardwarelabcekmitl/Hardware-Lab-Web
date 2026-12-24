"use server";

import { revalidatePath } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { featureRow, type FeatureInput } from "@/lib/feature-format";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// กรรมการเพิ่ม แก้ และลบรายการฟีเจอร์ของเว็บ สิทธิ์จริงอยู่ที่กฎของตาราง web_features (0026)
const MIGRATION = "0026_web_features.sql";
type Result = { error?: string };
const DENIED = { error: "ทำได้เฉพาะกรรมการ" };

export async function saveFeature(
  id: number | null,
  input: FeatureInput,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!isCommittee(await getMember())) return DENIED;
  const parsed = featureRow(input);
  if ("error" in parsed) return { error: parsed.error };
  const row = { ...parsed.row, updated_at: new Date().toISOString() };
  const supabase = await createSupabaseServer();
  const { error } =
    id === null
      ? await supabase.from("web_features").insert(row)
      : await supabase.from("web_features").update(row).eq("id", id);
  if (error) return { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION, true) };
  revalidatePath("/features");
  return {};
}

export async function deleteFeature(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!isCommittee(await getMember())) return DENIED;
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("web_features").delete().eq("id", id);
  if (error) return { error: dbMessage("ลบไม่สำเร็จ", error, MIGRATION, true) };
  revalidatePath("/features");
  return {};
}
