"use server";

import { getMember } from "@/lib/auth";
import { SKILLS } from "@/lib/data";
import { createSupabaseServer } from "@/lib/supabase/server";

// บันทึกทักษะของสมาชิกที่ล็อกอินอยู่ ลงตาราง member_skills
// แก้ได้เฉพาะของตัวเอง ตรวจที่นี่และที่กฎของตาราง (0007_member_skills.sql)
export async function saveSkills(input: {
  skills: Record<string, number>;
  want: string[];
}): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };

  const known = new Set(SKILLS.map((s) => s.id));
  const skills: Record<string, number> = {};
  for (const [id, lv] of Object.entries(input.skills ?? {}))
    if (known.has(id) && (lv === 1 || lv === 2 || lv === 3)) skills[id] = lv;
  const want = Array.isArray(input.want)
    ? [...new Set(input.want.filter((id) => known.has(id)))]
    : [];

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("member_skills")
    .upsert({
      person_slug: member.personSlug,
      skills,
      want,
      updated_at: new Date().toISOString(),
    });
  if (error) return { error: `บันทึกไม่สำเร็จ: ${error.message}` };
  return {};
}
