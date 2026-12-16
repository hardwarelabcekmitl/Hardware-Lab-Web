"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { dbMessage } from "@/lib/db-error";
import { trackById } from "@/lib/derive";
import { ABOUT_RE, GUIDE_KIND, GUIDE_LIMITS as L } from "@/lib/guide-format";
import { createSupabaseServer } from "@/lib/supabase/server";

// คลังความรู้: เขียน แก้ และลบคู่มือ สิทธิ์จริงอยู่ที่กฎของตาราง (0013)
// สมาชิกทุกคนเขียนวิธีทำและบทเรียนจากงานได้ ผู้เขียนกับกรรมการแก้และลบได้ คู่มือแล็บและคู่มือเฉพาะกรรมการเขียนได้เฉพาะกรรมการ
const MIGRATION = "0013_evidence_photos_guides.sql";
type Result = { error?: string; id?: number };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result => ({ error: dbMessage(prefix, error, MIGRATION) });

export type GuideInput = {
  title: string;
  kind: string;
  committeeOnly: boolean;
  about: string; // ว่าง = ไม่ระบุ
  summary: string;
  body: string;
};

export async function saveGuide(
  id: number | null,
  input: GuideInput,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const committee = isCommittee(member);
  const text = (v: unknown, n: number) =>
    String(v ?? "")
      .replace(/\r/g, "")
      .trim()
      .slice(0, n);
  const title = text(input.title, L.title);
  if (title.length < 3) return { error: "ตั้งชื่อคู่มืออย่างน้อย 3 ตัวอักษร" };
  if (!(input.kind in GUIDE_KIND)) return { error: "เลือกชนิดของคู่มือ" };
  if ((input.kind === "handbook" || input.committeeOnly) && !committee)
    return { error: "คู่มือแล็บและคู่มือเฉพาะกรรมการ เขียนได้เฉพาะกรรมการ" };
  const body = String(input.body ?? "")
    .replace(/\r/g, "")
    .slice(0, L.body);
  if (body.trim().length < 20)
    return { error: "เนื้อหาสั้นเกินไป เขียนอย่างน้อยหนึ่งถึงสองบรรทัด" };

  let about: string | null = null;
  if (input.about) {
    if (!ABOUT_RE.test(input.about)) return { error: "เลือกเรื่องที่เกี่ยวข้อง" };
    const [kind, a] = input.about.split(":");
    const known =
      kind === "skill"
        ? (await getCatalog()).skills.some((s) => s.id === a)
        : kind === "track"
          ? Boolean(trackById(a))
          : true;
    if (!known) return { error: "ไม่พบเรื่องที่เกี่ยวข้อง" };
    about = input.about;
  }

  const row = {
    title,
    kind: input.kind,
    audience: input.committeeOnly ? "committee" : "members",
    about,
    summary: text(input.summary, L.summary),
    body,
  };
  const supabase = await createSupabaseServer();
  if (id === null) {
    const { data, error } = await supabase
      .from("guides")
      .insert(row)
      .select("id")
      .single();
    if (error) return fail("บันทึกไม่สำเร็จ", error);
    revalidatePath("/guides", "layout");
    return { id: data.id };
  }
  const { data, error } = await supabase
    .from("guides")
    .update(row)
    .eq("id", id)
    .select("id");
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  if (!data?.length) return { error: "แก้ไขได้เฉพาะผู้เขียนหรือกรรมการ" };
  revalidatePath("/guides", "layout");
  return { id };
}

export async function deleteGuide(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await getMember())) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("guides")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return fail("ลบไม่สำเร็จ", error);
  if (!data?.length) return { error: "ลบได้เฉพาะผู้เขียนหรือกรรมการ" };
  revalidatePath("/guides", "layout");
  return {};
}
