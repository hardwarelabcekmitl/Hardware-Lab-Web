import { cache } from "react";
import { getMember } from "@/lib/auth";
import { SKILLS, type Level, type Member } from "@/lib/data";
import { yearLabel } from "@/lib/landing";
import { getPublicData } from "@/lib/public-data";
import { hasSupabase, skipAuth } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// รายชื่อสมาชิกจริงสำหรับหน้าหลังล็อกอิน ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// ชื่อเล่น ชั้นปี และรูป มาจากตาราง people (ชุดเดียวกับหน้าสาธารณะ) id ของสมาชิกคือ slug ของการ์ด
// ระดับทักษะและเรื่องที่อยากเรียน มาจากตาราง member_skills (supabase/migrations/0007_member_skills.sql)
// คนที่ยังไม่เคยกรอกจะไม่มีแถวในตารางนั้น จึงได้ทักษะว่าง
export type Roster = { members: Member[]; me: Member; meId: string | null };

type SkillRow = {
  person_slug: string;
  skills: Record<string, number> | null;
  want: string[] | null;
  track: string | null;
  consult: string | null;
};
const KNOWN = new Set(SKILLS.map((s) => s.id));

export const getRoster = cache(async (): Promise<Roster> => {
  const [{ people }, member] = await Promise.all([
    getPublicData(),
    getMember(),
  ]);

  const rows = new Map<string, SkillRow>();
  if (hasSupabase && !skipAuth) {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase
      .from("member_skills")
      .select("person_slug, skills, want, track, consult");
    if (error)
      console.warn(
        "[roster] อ่าน member_skills ไม่ได้ (รัน 0007_member_skills.sql แล้วหรือยัง):",
        error.message,
      );
    (data as SkillRow[] | null)?.forEach((r) => rows.set(r.person_slug, r));
  }

  const members: Member[] = people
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
      };
    })
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"));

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
  return { members, me, meId: me.id ? meId : null };
});
