"use server";

import { can } from "@/lib/permissions";
import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/auth";
import type { PostKind } from "@/lib/landing";
import { MEDIA_BUCKET, MEDIA_PUBLIC_PREFIX, isAllowedImage } from "@/lib/media";
import { PUBLIC_DATA_TAG } from "@/lib/public-data";
import { createSupabaseServer } from "@/lib/supabase/server";

// บันทึกโพสต์จากฟอร์มของกรรมการ (components/post-form.tsx)
// ตรวจสิทธิ์สองชั้น: ที่นี่ และกฎของตาราง activities ใน Supabase (0004_posts.sql)
export type SaveState = { error?: string };

const KINDS: PostKind[] = ["activity", "work", "award"];
const text = (f: FormData, k: string, max: number) =>
  String(f.get(k) ?? "")
    .trim()
    .slice(0, max);
const opt = (v: string) => (v ? v : null);

// slug จากชื่อโพสต์ภาษาอังกฤษ ชื่อไทยล้วนจะได้ slug สุ่ม
function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const tail = crypto.randomUUID().slice(0, 6);
  return base.length >= 3 ? `${base}-${tail}` : `post-${tail}`;
}

export async function savePost(
  _prev: SaveState,
  form: FormData,
): Promise<SaveState> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "posts.manage"))
    return { error: "เฉพาะกรรมการแล็บเท่านั้นที่สร้างหรือแก้โพสต์ได้" };

  const kind = text(form, "kind", 16) as PostKind;
  if (!KINDS.includes(kind)) return { error: "เลือกชนิดของโพสต์" };
  const title = text(form, "title", 120);
  if (!title) return { error: "ใส่ชื่อโพสต์" };
  const tag = text(form, "tag", 40) || "โพสต์";

  let cover: string | null = text(form, "cover", 500) || null;
  let gallery: string[] = [];
  try {
    gallery = JSON.parse(String(form.get("gallery") ?? "[]"));
  } catch {
    return { error: "รายการรูปไม่ถูกต้อง โหลดหน้าใหม่แล้วลองอีกครั้ง" };
  }
  if (!Array.isArray(gallery) || gallery.length > 30)
    return { error: "ใส่รูปเพิ่มได้ไม่เกิน 30 รูป" };
  if (
    (cover && !isAllowedImage(cover)) ||
    gallery.some((g) => typeof g !== "string" || !isAllowedImage(g))
  ) {
    return { error: "มีรูปที่ไม่ได้อัปโหลดผ่านเว็บนี้ อัปโหลดใหม่อีกครั้ง" };
  }
  if (!cover && gallery.length) cover = gallery.shift() ?? null;

  const row = {
    kind,
    title,
    tag,
    event: kind === "award" ? opt(text(form, "event", 120)) : null,
    client: opt(text(form, "client", 120)),
    date_text: opt(text(form, "date", 60)),
    detail: opt(text(form, "detail", 6000)),
    cover,
    gallery,
    is_public: form.get("is_public") === "on",
    updated_at: new Date().toISOString(),
  };

  const supabase = await createSupabaseServer();
  const existing = text(form, "slug", 80);
  let slug = existing;
  if (existing) {
    // รูปที่ถูกเอาออกจากโพสต์ จะลบออกจาก Storage หลังบันทึกสำเร็จ
    const { data: before } = await supabase
      .from("activities")
      .select("cover, gallery")
      .eq("slug", existing)
      .maybeSingle();
    const { error } = await supabase
      .from("activities")
      .update(row)
      .eq("slug", existing);
    if (error) return { error: `บันทึกไม่สำเร็จ: ${error.message}` };
    const keep = new Set([row.cover, ...row.gallery]);
    await removeImages(
      supabase,
      imagesOf(before).filter((u) => !keep.has(u)),
    );
  } else {
    slug = makeSlug(title);
    const { error } = await supabase
      .from("activities")
      .insert({ ...row, slug, created_by: member.email });
    if (error) return { error: `บันทึกไม่สำเร็จ: ${error.message}` };
  }

  refreshPublicPages();
  redirect(`/manage/posts?saved=${slug}`);
}

// สร้างหน้าสาธารณะทุกหน้าใหม่ทันที (หน้าแรก แถบบน หน้ารายละเอียด) ไม่ต้องรอ 5 นาที
function refreshPublicPages() {
  updateTag(PUBLIC_DATA_TAG);
  revalidatePath("/", "layout");
}

type Db = Awaited<ReturnType<typeof createSupabaseServer>>;

// ที่อยู่รูปทั้งหมดของโพสต์
const imagesOf = (
  r: { cover: string | null; gallery: string[] | null } | null,
) =>
  r
    ? [r.cover, ...(r.gallery ?? [])].filter((u): u is string => Boolean(u))
    : [];

// ลบรูปที่อยู่ใน bucket media ของแล็บ รูปเดิมในโค้ด (/landing/...) ไม่ถูกแตะ
// ลบไม่สำเร็จไม่ทำให้การบันทึกล้ม เหลือแค่ไฟล์ค้าง ลบเองได้ที่หน้า Storage ของ Supabase
async function removeImages(supabase: Db, urls: string[]) {
  const prefix = MEDIA_PUBLIC_PREFIX;
  if (!prefix) return;
  const paths = urls
    .filter((u) => u.startsWith(prefix))
    .map((u) => u.slice(prefix.length));
  if (!paths.length) return;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  if (error) console.warn("[posts] ลบรูปไม่สำเร็จ:", error.message);
}

// ลบโพสต์และรูปของโพสต์ กู้คืนไม่ได้ ปุ่มในฟอร์มถามยืนยันก่อน
export async function deletePost(slug: string): Promise<SaveState> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "posts.manage"))
    return { error: "เฉพาะกรรมการแล็บเท่านั้นที่ลบโพสต์ได้" };
  const supabase = await createSupabaseServer();
  const { data: before } = await supabase
    .from("activities")
    .select("cover, gallery")
    .eq("slug", slug)
    .maybeSingle();
  if (!before) return { error: "ไม่พบโพสต์นี้ หรือถูกลบไปแล้ว" };
  const { data: gone, error } = await supabase
    .from("activities")
    .delete()
    .eq("slug", slug)
    .select("slug");
  if (error) return { error: `ลบไม่สำเร็จ: ${error.message}` };
  if (!gone?.length)
    return {
      error: "ลบไม่สำเร็จ ยังไม่มีสิทธิ์ลบ (รัน 0006_delete_posts.sql แล้วหรือยัง)",
    };
  await removeImages(supabase, imagesOf(before));
  refreshPublicPages();
  redirect("/manage/posts?deleted=1");
}
