"use server";

import { can } from "@/lib/permissions";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/auth";
import { MEDIA_BUCKET, MEDIA_PUBLIC_PREFIX, isAllowedImage } from "@/lib/media";
import {
  cleanFields,
  cleanOwners,
  closesFromDate,
} from "@/lib/open-event-format";
import { PUBLIC_EVENTS_TAG } from "@/lib/public-events";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// บันทึกและลบอีเวนต์จากฟอร์มของกรรมการ (components/event-form.tsx)
// ตรวจสิทธิ์สองชั้น: ที่นี่ และกฎของตาราง open_events (0016_open_events.sql)
export type SaveState = { error?: string };

const text = (f: FormData, k: string, max: number) =>
  String(f.get(k) ?? "")
    .trim()
    .slice(0, max);
const json = (f: FormData, k: string): unknown => {
  try {
    return JSON.parse(String(f.get(k) ?? "[]"));
  } catch {
    return null;
  }
};

// slug จากชื่ออีเวนต์ภาษาอังกฤษ ชื่อไทยล้วนจะได้ slug สุ่ม
function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const tail = crypto.randomUUID().slice(0, 6);
  return base.length >= 3 ? `${base}-${tail}` : `event-${tail}`;
}

export async function saveEvent(
  _prev: SaveState,
  form: FormData,
): Promise<SaveState> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage"))
    return { error: "เฉพาะกรรมการแล็บเท่านั้นที่สร้างหรือแก้อีเวนต์ได้" };

  const title = text(form, "title", 120);
  if (!title) return { error: "ใส่ชื่ออีเวนต์" };

  const f = cleanFields(json(form, "fields"));
  if ("error" in f) return { error: f.error };
  // รูปและลิงก์อยู่ในรายละเอียด (แทรกจากฟอร์ม) รูปที่ไม่ได้อยู่ในที่เก็บของแล็บจะแสดงเป็นลิงก์แทน (components/rich-text.tsx)
  const cover: string | null = text(form, "cover", 500) || null;
  if (cover && !isAllowedImage(cover))
    return { error: "รูปปกไม่ได้อัปโหลดผ่านเว็บนี้ อัปโหลดใหม่อีกครั้ง" };
  const detail = text(form, "detail", 6000);

  const closesDate = text(form, "closes", 10);
  const closes_at = closesDate ? closesFromDate(closesDate) : null;
  if (closesDate && !closes_at) return { error: "วันปิดรับไม่ถูกต้อง" };

  // ตัวเลือกพึ่งกันตามลำดับ: รับเฉพาะ KMITL > ส่งได้ครั้งเดียว > แก้ไขคำตอบได้ (กฎเดียวกับ constraint ใน 0019)
  const kmitl = form.get("kmitl_only") === "on";
  const once = kmitl && form.get("one_per_account") === "on";

  // ผู้รับผิดชอบ (0032): ผู้ที่ไม่ใช่กรรมการต้องอยู่ในรายชื่อเสมอ ไม่งั้นบันทึกแล้วจะมองไม่เห็นอีเวนต์ของตัวเอง
  const shared = form.get("shared") === "on";
  const owners = cleanOwners(json(form, "owners"));
  const committee = member.perms.includes("all");
  if (!committee && !shared) {
    if (!member.personId)
      return { error: "บัญชีนี้ยังไม่มีการ์ด จึงเป็นผู้รับผิดชอบไม่ได้ เปิดให้ผู้มีสิทธิ์รับสมัครทุกคนเห็นแทน" };
    if (!owners.includes(member.personId)) owners.unshift(member.personId);
  }

  const row = {
    title,
    owners: owners.map(Number),
    shared,
    tag: text(form, "tag", 40) || "อีเวนต์",
    detail: detail || null,
    cover,
    gallery: [] as string[],
    links: [],
    fields: f.fields,
    closes_at,
    accepting: form.get("accepting") === "on",
    is_public: form.get("is_public") === "on",
    kmitl_only: kmitl,
    one_per_account: once,
    allow_edit: once && form.get("allow_edit") === "on",
    done_message: text(form, "done_message", 3000) || null,
    updated_at: new Date().toISOString(),
  };

  const supabase = await createSupabaseServer();
  let id = text(form, "id", 40);
  if (id) {
    const { data: before } = await supabase
      .from("open_events")
      .select("cover, gallery, detail, done_message")
      .eq("id", id)
      .maybeSingle();
    const { data: saved, error } = await supabase
      .from("open_events")
      .update(row)
      .eq("id", id)
      .select("id");
    if (error) return { error: `บันทึกไม่สำเร็จ: ${dbHint(error)}` };
    if (!saved?.length) return { error: "บันทึกไม่สำเร็จ คุณไม่ได้เป็นผู้รับผิดชอบอีเวนต์นี้" };
    const keep = new Set(imagesOf(row));
    await removeImages(supabase, imagesOf(before).filter((u) => !keep.has(u)));
  } else {
    const { data, error } = await supabase
      .from("open_events")
      .insert({ ...row, slug: makeSlug(title), created_by: member.personId ? Number(member.personId) : null })
      .select("id")
      .single();
    if (error)
      return {
        error: `บันทึกไม่สำเร็จ: ${dbHint(error)}`,
      };
    id = data.id;
  }

  refresh();
  redirect(`/manage/events/${id}?saved=1`);
}

// ลบอีเวนต์ ใบสมัครทั้งหมด ไฟล์ของผู้สมัคร และรูปของอีเวนต์ กู้คืนไม่ได้
export async function deleteEvent(id: string): Promise<SaveState> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage"))
    return { error: "เฉพาะกรรมการแล็บเท่านั้นที่ลบอีเวนต์ได้" };
  const supabase = await createSupabaseServer();
  const { data: before } = await supabase
    .from("open_events")
    .select("cover, gallery, detail, done_message")
    .eq("id", id)
    .maybeSingle();
  if (!before) return { error: "ไม่พบอีเวนต์นี้ หรือถูกลบไปแล้ว" };

  // ไฟล์ของผู้สมัครอยู่ในโฟลเดอร์ <id>/ ของ bucket applications
  const files = supabase.storage.from("applications");
  for (;;) {
    const { data: list } = await files.list(id, { limit: 100 });
    if (!list?.length) break;
    const { error } = await files.remove(list.map((o) => `${id}/${o.name}`));
    if (error) {
      console.warn("[events] ลบไฟล์ผู้สมัครไม่สำเร็จ:", error.message);
      break;
    }
  }
  const { error } = await supabase.from("open_events").delete().eq("id", id);
  if (error) return { error: `ลบไม่สำเร็จ: ${error.message}` };
  await removeImages(supabase, imagesOf(before));
  refresh();
  redirect("/manage/events?deleted=1");
}

const dbHint = (e: { message: string; code?: string }) =>
  e.code === "42703" || e.code === "PGRST204"
    ? `${e.message} (รัน 0032_event_owners.sql แล้วหรือยัง)`
    : e.message;

function refresh() {
  updateTag(PUBLIC_EVENTS_TAG);
  revalidatePath("/events", "layout");
  revalidatePath("/manage/events", "layout");
}

type Db = Awaited<ReturnType<typeof createSupabaseServer>>;
// รูปทั้งหมดของอีเวนต์: รูปปก รูปที่แทรกในรายละเอียด และรูปเพิ่มแบบเดิม (ช่อง gallery ไม่ได้ใช้แล้ว)
const imagesOf = (
  r: {
    cover: string | null;
    gallery: string[] | null;
    detail: string | null;
    done_message?: string | null;
  } | null,
) =>
  r
    ? [
        r.cover,
        ...(r.gallery ?? []),
        ...[...`${r.detail ?? ""}\n${r.done_message ?? ""}`.matchAll(/!\[[^\]]*\]\((\S+)\)/g)].map((m) => m[1]),
      ].filter((u): u is string => Boolean(u))
    : [];

// ลบได้เฉพาะรูปในโฟลเดอร์ events/ ของ bucket media (กฎใน 0016) ลบไม่สำเร็จไม่ทำให้การบันทึกล้ม
async function removeImages(supabase: Db, urls: string[]) {
  const prefix = MEDIA_PUBLIC_PREFIX;
  if (!prefix) return;
  const paths = urls
    .filter((u) => u.startsWith(`${prefix}events/`))
    .map((u) => u.slice(prefix.length));
  if (!paths.length) return;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  if (error) console.warn("[events] ลบรูปไม่สำเร็จ:", error.message);
}
