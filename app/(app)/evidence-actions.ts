"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { getMember, isReviewer } from "@/lib/auth";
import type { Catalog } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { dbMessage } from "@/lib/db-error";
import { PUBLIC_DATA_TAG } from "@/lib/public-data";
import { createSupabaseServer } from "@/lib/supabase/server";

// ส่ง ถอน และตรวจผลงานที่ใช้ประเมินระดับทักษะ (ตาราง skill_evidence ใน 0010)
const MIGRATION = "0010_skill_evidence.sql";
type Result = { error?: string };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result =>
  error.code === "P0001"
    ? { error: error.message }
    : { error: dbMessage(prefix, error, MIGRATION) };
const refresh = () => {
  revalidatePath("/tracks", "layout");
  revalidatePath("/members", "layout");
  revalidatePath("/basics");
  revalidatePath("/years");
  revalidatePath("/admin/reviews");
  // ทักษะที่รับรองแล้วแสดงในหน้าโปรไฟล์สาธารณะ
  updateTag(PUBLIC_DATA_TAG);
};

// เรื่องที่ส่งได้ต้องมีจริงในรายการทักษะหรือในแผนที่ของสาย
function validTarget(catalog: Catalog, target: string) {
  const [kind, a, b] = target.split(":");
  if (kind === "skill")
    return catalog.skills.some((s) => s.id === a) && b === undefined;
  if (kind === "track")
    return Boolean(
      catalog.maps[a]?.nodes.some((n) => n.id === b && n.id !== "basics"),
    );
  return false;
}

export async function submitEvidence(input: {
  target: string;
  level: number;
  url: string;
  note: string;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  if (!validTarget(await getCatalog(), String(input.target)))
    return { error: "ไม่พบเรื่องที่จะส่งผลงาน" };
  const level = input.level === 3 ? 3 : 2;
  let url: string;
  try {
    const u = new URL(String(input.url ?? "").trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    url = u.toString().slice(0, 500);
  } catch {
    return { error: "ลิงก์ผลงานต้องขึ้นต้นด้วย https://" };
  }
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("skill_evidence").insert({
    person_slug: member.personSlug,
    target: input.target,
    level,
    url,
    note: String(input.note ?? "")
      .trim()
      .slice(0, 600),
  });
  if (error) return fail("ส่งไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function withdrawEvidence(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("skill_evidence")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return fail("ถอนไม่สำเร็จ", error);
  if (!data?.length) return { error: "ถอนได้เฉพาะของตัวเองที่ยังไม่ผ่าน" };
  refresh();
  return {};
}

export async function reviewEvidence(
  id: number,
  approve: boolean,
  note: string,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  // ฐานข้อมูลตรวจอีกชั้นว่าหัวข้อนี้อยู่ในสายที่คนนี้ดูแลหรือไม่ (review_evidence ใน 0012)
  if (!isReviewer(member)) return { error: "ตรวจได้เฉพาะกรรมการหรือหัวหน้าสาย" };
  if (!approve && !String(note ?? "").trim())
    return {
      error: "ถ้าไม่ผ่าน ต้องเขียนเหตุผลสั้น ๆ ให้เจ้าของผลงานทราบว่าต้องทำอะไรเพิ่ม",
    };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("review_evidence", {
    p_id: id,
    p_approve: approve,
    p_note: String(note ?? "")
      .trim()
      .slice(0, 600),
  });
  if (error) return fail("บันทึกผลตรวจไม่สำเร็จ", error);
  refresh();
  return {};
}
