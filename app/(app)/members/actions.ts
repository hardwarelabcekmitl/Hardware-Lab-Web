"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { getMember } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { TRACK_GROUPS } from "@/lib/data";
import { dbMessage } from "@/lib/db-error";
import { MEDIA_BUCKET, MEDIA_PUBLIC_PREFIX } from "@/lib/media";
import {
  LIMITS,
  LINK_KINDS,
  normalizeLink,
  type Profile,
} from "@/lib/profiles";
import { PUBLIC_DATA_TAG } from "@/lib/public-data";
import { createSupabaseServer } from "@/lib/supabase/server";

// บันทึกทักษะของสมาชิกที่ล็อกอินอยู่ ลงตาราง member_skills
// แก้ได้เฉพาะของตัวเอง ตรวจที่นี่และที่กฎของตาราง (0007_member_skills.sql)
export async function saveSkills(input: {
  skills: Record<string, number>;
  want: string[];
}): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };

  const known = new Set((await getCatalog()).skills.map((s) => s.id));
  const skills: Record<string, number> = {};
  for (const [id, lv] of Object.entries(input.skills ?? {}))
    if (known.has(id) && (lv === 1 || lv === 2 || lv === 3)) skills[id] = lv;
  const want = Array.isArray(input.want)
    ? [...new Set(input.want.filter((id) => known.has(id)))]
    : [];

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("member_skills").upsert({
    person_slug: member.personSlug,
    skills,
    want,
    updated_at: new Date().toISOString(),
  });
  if (error)
    return { error: dbMessage("บันทึกไม่สำเร็จ", error, "0007_member_skills.sql") };
  return {};
}

// บันทึกโปรไฟล์แบบ CV (ตาราง profiles ทุกคนเห็นในหน้าสาธารณะ) กับสายและ "ถามได้เรื่อง" (ตาราง member_skills เห็นเฉพาะคนในแล็บ)
// รับค่าจากเบราว์เซอร์ จึงตรวจและตัดความยาวทุกช่องอีกรอบที่นี่
export type ProfileInput = Profile & { track: string | null; consult: string };

export async function saveProfile(
  input: ProfileInput,
): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const slug = member.personSlug;
  const text = (v: unknown, n: number) =>
    typeof v === "string" ? v.replace(/\r/g, "").trim().slice(0, n) : "";

  const links: Profile["links"] = {};
  for (const k of LINK_KINDS) {
    const raw = text(input.links?.[k.id], 300);
    if (!raw) continue;
    const v = normalizeLink(k.id, raw);
    if (!v) return { error: `${k.label} ใช้ไม่ได้ ตรวจรูปแบบอีกครั้ง` };
    links[k.id] = v;
  }
  const works = (Array.isArray(input.works) ? input.works : [])
    .map((w) => ({
      title: text(w?.title, LIMITS.workTitle),
      detail: text(w?.detail, LIMITS.workDetail),
      url: text(w?.url, 300)
        ? (normalizeLink("website", text(w?.url, 300)) ?? "")
        : "",
      year: text(w?.year, 10),
    }))
    .filter((w) => w.title)
    .slice(0, LIMITS.works);
  const specialties = [
    ...new Set(
      (Array.isArray(input.specialties) ? input.specialties : [])
        .map((s) => text(s, LIMITS.specialty))
        .filter(Boolean),
    ),
  ].slice(0, LIMITS.specialties);
  const own = MEDIA_PUBLIC_PREFIX
    ? `${MEDIA_PUBLIC_PREFIX}people/${slug}/`
    : null;
  // รับเฉพาะรูปในโฟลเดอร์ของตัวเองใน bucket ของแล็บ
  const photo =
    own && typeof input.photo === "string" && input.photo.startsWith(own)
      ? input.photo
      : null;
  const tracks = new Set(
    TRACK_GROUPS.flatMap((g) => g.tracks.map((t) => t.id)),
  );
  const track = input.track && tracks.has(input.track) ? input.track : null;

  const supabase = await createSupabaseServer();
  const { data: before } = await supabase
    .from("profiles")
    .select("photo")
    .eq("person_slug", slug)
    .maybeSingle();
  const row = {
    person_slug: slug,
    photo,
    headline: text(input.headline, LIMITS.headline),
    about: text(input.about, LIMITS.about),
    specialties,
    links,
    works,
    updated_at: new Date().toISOString(),
  };
  // ช่อง show_certified มาใน 0012 ถ้ายังไม่ได้รัน (PGRST204 = ไม่มีช่องนี้) บันทึกส่วนที่เหลือไปก่อน
  const saveProfileRow = async () => {
    const first = await supabase
      .from("profiles")
      .upsert({ ...row, show_certified: input.showCertified !== false });
    return first.error?.code === "PGRST204"
      ? supabase.from("profiles").upsert(row)
      : first;
  };
  const [p, s] = await Promise.all([
    saveProfileRow(),
    supabase.from("member_skills").upsert({
      person_slug: slug,
      track,
      consult: text(input.consult, 200),
      updated_at: new Date().toISOString(),
    }),
  ]);
  const error = p.error ?? s.error;
  if (error)
    return {
      error: dbMessage("บันทึกไม่สำเร็จ", error, "0009_profiles_sessions.sql"),
    };

  // เปลี่ยนรูปแล้ว ลบรูปเก่าของตัวเองออก ไม่ให้กินพื้นที่ (ลบไม่ได้ก็ไม่เป็นไร ไม่กระทบโปรไฟล์)
  const old = before?.photo as string | null | undefined;
  if (
    own &&
    MEDIA_PUBLIC_PREFIX &&
    old &&
    old !== photo &&
    old.startsWith(own)
  ) {
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([old.slice(MEDIA_PUBLIC_PREFIX.length)]);
  }
  // หน้าสาธารณะใช้ข้อมูลที่ cache ไว้ ล้างป้ายเพื่อให้เห็นของใหม่ทันที
  updateTag(PUBLIC_DATA_TAG);
  revalidatePath(`/people/${slug}`);
  revalidatePath("/members", "layout");
  return {};
}
