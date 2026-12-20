"use server";

import { PROFILENAME_RE, PROFILENAME_RULE } from "@/lib/profilename";
import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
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
import { inOwnFolder, ownPhotoPrefixes } from "@/lib/own-folders";
import { createSupabaseServer } from "@/lib/supabase/server";
import { NAME_MAX } from "@/lib/person-name";

// บันทึกทักษะของสมาชิกที่ล็อกอินอยู่ ลงตาราง member_skills
// แก้ได้เฉพาะของตัวเอง ตรวจที่นี่และที่กฎของตาราง (0007_member_skills.sql)
export async function saveSkills(input: {
  skills: Record<string, number>;
  want: string[];
}): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };

  const known = new Set((await getCatalog()).skills.map((s) => s.id));
  const skills: Record<string, number> = {};
  for (const [id, lv] of Object.entries(input.skills ?? {}))
    if (known.has(id) && (lv === 1 || lv === 2 || lv === 3)) skills[id] = lv;
  const want = Array.isArray(input.want)
    ? [...new Set(input.want.filter((id) => known.has(id)))]
    : [];

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("member_skills").upsert({
    person_id: Number(member.personId),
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
export type ProfileInput = Profile & {
  track: string | null;
  consult: string;
  profilename?: string; // ชื่อในลิงก์หน้าสาธารณะ ไม่ส่ง = ไม่เปลี่ยน
  firstName?: string; // ชื่อและนามสกุลของตัวเอง ไม่ส่ง = ไม่เปลี่ยน (0029)
  lastName?: string;
  namePublic?: boolean; // แสดงชื่อและนามสกุลในหน้าสาธารณะ ไม่ส่ง = ไม่เปลี่ยน (0028)
};

export async function saveProfile(
  input: ProfileInput,
): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const personId = member.personId;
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
  const supabase = await createSupabaseServer();
  const own = await ownPhotoPrefixes(supabase, personId);
  // รับเฉพาะรูปในโฟลเดอร์ของตัวเองใน bucket ของแล็บ (people/<id>/ หรือโฟลเดอร์เดิม people/<slug เดิม>/)
  const photo =
    typeof input.photo === "string" && inOwnFolder(input.photo, own)
      ? input.photo
      : null;
  const tracks = new Set(
    TRACK_GROUPS.flatMap((g) => g.tracks.map((t) => t.id)),
  );
  const track = input.track && tracks.has(input.track) ? input.track : null;

  // ชื่อโปรไฟล์ก่อน เพราะเป็นส่วนที่ไม่ผ่านได้บ่อยที่สุด (ซ้ำกับสมาชิกคนอื่น) ฐานข้อมูลตรวจซ้ำใน set_profilename
  if (typeof input.profilename === "string") {
    const name = input.profilename.trim().toLowerCase();
    if (!PROFILENAME_RE.test(name)) return { error: `ชื่อโปรไฟล์${PROFILENAME_RULE}` };
    const { error: nameError } = await supabase.rpc("set_profilename", {
      p_person: Number(personId),
      p_name: name,
    });
    if (nameError)
      return {
        error:
          nameError.code === "P0001"
            ? nameError.message
            : dbMessage("บันทึกชื่อโปรไฟล์ไม่สำเร็จ", nameError),
      };
  }

  // แก้ชื่อและนามสกุลของตัวเอง ฟังก์ชันตรวจความยาวและแก้ได้เฉพาะแถวของคนที่เรียก (0029)
  // ทำก่อนการเปิดปิดการแสดง เพราะคนที่เพิ่งใส่ชื่อครั้งแรกยังไม่มีแถวให้เปิดปิด
  if (typeof input.firstName === "string") {
    const first = input.firstName.trim().slice(0, NAME_MAX);
    const last = (input.lastName ?? "").trim().slice(0, NAME_MAX);
    if (!first) return { error: "ใส่ชื่อ" };
    const { error: saveNameError } = await supabase.rpc("set_my_name", {
      p_first: first,
      p_last: last,
    });
    if (saveNameError)
      return {
        error:
          saveNameError.code === "P0001"
            ? saveNameError.message
            : saveNameError.code === "PGRST202"
              ? "ยังแก้ชื่อไม่ได้ กรรมการต้องรัน 0029_set_my_name.sql ใน Supabase ก่อน"
              : dbMessage("บันทึกชื่อและนามสกุลไม่สำเร็จ", saveNameError, "0029_set_my_name.sql"),
      };
  }

  // เปิดปิดการแสดงชื่อและนามสกุลของตัวเอง ฟังก์ชันแก้ได้เฉพาะแถวของคนที่เรียก (0028)
  if (typeof input.namePublic === "boolean") {
    const { error: showError } = await supabase.rpc("set_name_public", {
      p_show: input.namePublic,
    });
    if (showError)
      return {
        error:
          showError.code === "P0001"
            ? showError.message
            : dbMessage(
                "บันทึกการแสดงชื่อไม่สำเร็จ",
                showError,
                "0028_person_names.sql",
              ),
      };
  }

  const { data: before } = await supabase
    .from("profiles")
    .select("photo")
    .eq("person_id", Number(personId))
    .maybeSingle();
  const row = {
    person_id: Number(personId),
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
      person_id: Number(personId),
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
  if (MEDIA_PUBLIC_PREFIX && old && old !== photo && inOwnFolder(old, own)) {
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([old.slice(MEDIA_PUBLIC_PREFIX.length)]);
  }
  // หน้าสาธารณะใช้ข้อมูลที่ cache ไว้ ล้างป้ายเพื่อให้เห็นของใหม่ทันที
  updateTag(PUBLIC_DATA_TAG);
  revalidatePath("/profile", "layout");
  revalidatePath("/members", "layout");
  return {};
}

// ช่อง caps และ notes กับฟังก์ชันสองตัวนี้มาใน 0013
const NEEDS_0013 =
  "ยังใช้ไม่ได้ กรรมการต้องรัน 0013_evidence_photos_guides.sql ใน Supabase ก่อน";

// กรรมการปรับระดับทักษะของสมาชิก ต้องใส่เหตุผล ระดับที่ตั้งเป็นเพดานที่สมาชิกตั้งเองเกินไม่ได้
// จนกว่าผลงานของทักษะนั้นจะผ่านการตรวจ (ฟังก์ชัน admin_set_skill ตรวจสิทธิ์อีกชั้น)
export async function adminSetSkill(input: {
  person: string;
  skill: string;
  level: number;
  reason: string;
}): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !isCommittee(member))
    return { error: "ปรับระดับของสมาชิกได้เฉพาะกรรมการ" };
  if (input.person === member.personId)
    return { error: "ปรับระดับของตัวเองไม่ได้ ต้องให้กรรมการคนอื่นทำ" };
  if (!(await getCatalog()).skills.some((s) => s.id === input.skill))
    return { error: "ไม่พบทักษะนี้" };
  const level = Number(input.level);
  if (![0, 1, 2, 3].includes(level)) return { error: "เลือกระดับ" };
  const reason = String(input.reason ?? "")
    .trim()
    .slice(0, 300);
  if (reason.length < 3) return { error: "ต้องใส่เหตุผลที่ปรับระดับ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("admin_set_skill", {
    p_person: Number(input.person),
    p_skill: input.skill,
    p_level: level,
    p_reason: reason,
  });
  if (error)
    return {
      error:
        error.code === "PGRST202"
          ? NEEDS_0013
          : error.code === "P0001"
            ? error.message
            : dbMessage("ปรับระดับไม่สำเร็จ", error),
    };
  revalidatePath("/", "layout");
  return {};
}

// สมาชิกเขียนบันทึกของตัวเองต่อทักษะ: ทำอะไรได้ในทักษะนั้น ว่าง = ลบ
export async function saveSkillNote(input: {
  skill: string;
  note: string;
}): Promise<{ error?: string }> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  if (!(await getCatalog()).skills.some((s) => s.id === input.skill))
    return { error: "ไม่พบทักษะนี้" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("set_skill_note", {
    p_skill: input.skill,
    p_note: String(input.note ?? "")
      .trim()
      .slice(0, 300),
  });
  if (error)
    return {
      error:
        error.code === "PGRST202"
          ? NEEDS_0013
          : error.code === "P0001"
            ? error.message
            : dbMessage("บันทึกไม่สำเร็จ", error),
    };
  revalidatePath("/", "layout");
  return {};
}
