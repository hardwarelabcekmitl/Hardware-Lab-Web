import { cache } from "react";
import { sampleOn } from "@/lib/sample-mode";
import { getMember } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import type { Level, Member } from "@/lib/data";
import { yearLabel, type Lab, type Person, type Year } from "@/lib/landing";
import { toProfile } from "@/lib/profiles";
import { cardPhotoUrl } from "@/lib/media";
import { getPublicData } from "@/lib/public-data";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { applySampleSkills } from "@/lib/dev-sample";

// รายชื่อสมาชิกจริงสำหรับหน้าหลังล็อกอิน ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// ชื่อเล่น ชั้นปี และรูป มาจากตาราง people (ชุดเดียวกับหน้าสาธารณะ) id ของสมาชิกคือ slug ของการ์ด
// ระดับทักษะและเรื่องที่อยากเรียน มาจากตาราง member_skills (supabase/migrations/0007_member_skills.sql)
// คนที่ยังไม่เคยกรอกจะไม่มีแถวในตารางนั้น จึงได้ทักษะว่าง
// การ์ดที่ซ่อนจากหน้าสาธารณะ (is_public = false) ยังเป็นสมาชิก จึงอ่านเพิ่มด้วยบัญชีที่ล็อกอิน (กฎใน 0011)
// การ์ดของคนที่ออกจากแล็บแล้ว (left_at ไม่ว่าง) ไม่แสดง
export type Roster = {
  members: Member[];
  me: Member;
  meId: string | null;
  hidden: Person[]; // การ์ดที่ซ่อนจากหน้าสาธารณะ พร้อมโปรไฟล์ ใช้ในหน้าโปรไฟล์หลังล็อกอิน
};

type SkillRow = {
  person_slug: string;
  skills: Record<string, number> | null;
  want: string[] | null;
  track: string | null;
  consult: string | null;
  // สองช่องนี้มาใน 0013
  caps?: Record<string, number> | null;
  notes?: Record<string, string> | null;
};

export const getRoster = cache(async (): Promise<Roster> => {
  const [{ people }, member, catalog] = await Promise.all([
    getPublicData(),
    getMember(),
    getCatalog(),
  ]);
  const KNOWN = new Set(catalog.skills.map((s) => s.id));

  const rows = new Map<string, SkillRow>();
  const verified: Record<string, Record<string, 2 | 3>> = {};
  let hidden: Person[] = [];
  const sample = await sampleOn();
  if (hasSupabase && !sample) {
    const supabase = await createSupabaseServer();
    const [skills, hid, approved] = await Promise.all([
      // select("*") เพราะช่อง caps และ notes มาใน 0013 ถ้าระบุชื่อช่องที่ยังไม่มี จะอ่านไม่ได้ทั้งตาราง
      supabase.from("member_skills").select("*"),
      // ก่อนรัน 0011 ช่อง left_at ยังไม่มี คำถามนี้จะ error แล้วถูกข้ามไป
      supabase
        .from("people")
        .select("slug, nickname, year, photo, labs")
        .eq("is_public", false)
        .is("left_at", null),
      // ผลงานของทักษะที่ผ่านการตรวจ ใช้บอกว่าระดับไหนรับรองแล้ว (กฎของตารางให้สมาชิกทุกคนเห็นที่ผ่านแล้ว)
      supabase
        .from("skill_evidence")
        .select("person_slug, target, level")
        .eq("status", "approved")
        .like("target", "skill:%"),
    ]);
    for (const r of (approved.data ?? []) as {
      person_slug: string;
      target: string;
      level: number;
    }[]) {
      const id = r.target.slice(6);
      const of = (verified[r.person_slug] ??= {});
      if (r.level === 3 || (r.level === 2 && of[id] !== 3)) of[id] = r.level;
    }
    if (skills.error)
      console.warn(
        "[roster] อ่าน member_skills ไม่ได้ (รัน 0007_member_skills.sql แล้วหรือยัง):",
        skills.error.message,
      );
    (skills.data as SkillRow[] | null)?.forEach((r) =>
      rows.set(r.person_slug, r),
    );
    const hiddenRows = hid.error ? [] : (hid.data ?? []);
    if (hiddenRows.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("*")
        .in(
          "person_slug",
          hiddenRows.map((r) => r.slug),
        );
      const profileOf = new Map(
        (profs ?? []).map((r) => [r.person_slug as string, toProfile(r)]),
      );
      hidden = hiddenRows.map((r) => ({
        slug: r.slug,
        nick: r.nickname,
        year: (r.year === "grad" ? "grad" : Number(r.year)) as Year,
        labs: ((r.labs as string[] | null) ?? ["hardware"]).filter(
          (l): l is Lab => l === "hardware" || l === "smc",
        ),
        image: profileOf.get(r.slug)?.photo ?? cardPhotoUrl(r.photo),
        profile: profileOf.get(r.slug),
      }));
    }
  }

  // การ์ดที่เพิ่งถูกซ่อนอาจยังอยู่ในข้อมูลสาธารณะที่ cache ไว้ กันชื่อซ้ำ
  const shown = new Set(people.map((p) => p.slug));
  hidden = hidden.filter((p) => !shown.has(p.slug));

  const members: Member[] = [...people, ...hidden]
    .map((p) => {
      const r = rows.get(p.slug);
      const skills: Record<string, Level> = {};
      // ข้ามรหัสทักษะที่ไม่มีในรายการปัจจุบัน
      for (const [id, lv] of Object.entries(r?.skills ?? {}))
        if (KNOWN.has(id) && (lv === 1 || lv === 2 || lv === 3))
          skills[id] = lv;
      return {
        id: p.slug,
        nick: p.nick,
        year: yearLabel(p.year),
        track: r?.track ?? null,
        consult: r?.consult ?? "",
        skills,
        want: (r?.want ?? []).filter((id) => KNOWN.has(id)),
        image: p.image,
        verified: verified[p.slug] ?? {},
        caps: Object.fromEntries(
          Object.entries(r?.caps ?? {}).filter(
            ([id, lv]) => KNOWN.has(id) && [0, 1, 2, 3].includes(lv),
          ),
        ) as Record<string, Level>,
        notes: Object.fromEntries(
          Object.entries(r?.notes ?? {}).filter(
            ([id, t]) => KNOWN.has(id) && typeof t === "string" && t,
          ),
        ),
      };
    })
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"));

  if (sample) applySampleSkills(members, catalog.skills);

  const meId = member?.personSlug ?? null;
  // สมาชิกที่ล็อกอินได้แต่ยังไม่มีการ์ด จะเห็นหน้าได้ แต่ยังไม่มีโปรไฟล์ให้แก้
  const me = members.find((m) => m.id === meId) ?? {
    id: "",
    nick: member?.nickname ?? "",
    year: "",
    track: null,
    consult: "",
    skills: {},
    want: [],
  };
  return { members, me, meId: me.id ? meId : null, hidden };
});
