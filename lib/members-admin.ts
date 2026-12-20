import type { Lab } from "@/lib/landing";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";
import { sampleAdminMembers } from "@/lib/dev-sample";
import type { NameRow } from "@/lib/person-name";

// รายชื่อสมาชิกทั้งหมดสำหรับหน้าจัดการของกรรมการ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// มีรหัสนักศึกษาและอีเมล กฎของตาราง members ให้อ่านทุกแถวได้เฉพาะกรรมการ ห้ามส่งข้อมูลนี้ไปหน้าของสมาชิกทั่วไป
export type AdminMember = {
  studentId: string;
  email: string;
  nickname: string;
  year: string; // '1' ถึง '4' หรือ 'grad'
  committee: boolean; // อยู่ใน role กรรมการ (0023)
  roles: string[]; // ชื่อ role ที่อยู่ ไม่นับ role สมาชิกซึ่งทุกคนอยู่แล้ว
  slug: string | null; // การ์ดของคนนี้ ไม่มี = ล็อกอินได้แต่ยังไม่มีโปรไฟล์
  labs: Lab[];
  isPublic: boolean;
  leadTracks: string[]; // สายที่เป็นหัวหน้าสาย
  firstName: string; // ชื่อและนามสกุล (person_names ใน 0028) ว่าง = ยังไม่ได้ใส่
  lastName: string;
  roomAccess: boolean; // มีสิทธิ์เข้าห้อง 503 (0027)
  loanBlocked: boolean; // ถูกระงับสิทธิ์ยืมอุปกรณ์ (0027)
};

export async function getAdminMembers(): Promise<{
  items: AdminMember[];
  error?: string;
}> {
  if (await sampleOn()) return { items: await sampleAdminMembers() };
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const [m, p, mr, nm] = await Promise.all([
    supabase.from("members").select("*").order("year").order("nickname"),
    // left_at มาจาก 0011 ถ้ายังไม่ได้รันจะ error
    supabase.from("people").select("id, labs, is_public, left_at"),
    // role ของแต่ละคน (0020) ถ้ายังไม่มีตาราง ใช้ members.role แบบเดิม
    supabase.from("member_roles").select("person_id, roles(key, name, perms)"),
    // ชื่อและนามสกุล (0028) ถ้ายังไม่มีตารางจะ error แล้วถือว่ายังไม่มีชื่อ
    supabase.from("person_names").select("person_id, first_name, last_name"),
  ]);
  const nameOf = new Map(
    ((nm.error ? [] : (nm.data ?? [])) as NameRow[]).map((r) => [
      String(r.person_id),
      r,
    ]),
  );
  const error = m.error ?? p.error;
  if (error) {
    console.warn("[members-admin] อ่านไม่ได้ (รัน 0011 แล้วหรือยัง):", error.message);
    return { items: [], error: error.message };
  }
  const cards = new Map((p.data ?? []).map((r) => [String(r.id), r]));
  const rolesOf = new Map<string, { name: string; all: boolean }[]>();
  for (const row of (mr.data ?? []) as unknown as {
    person_id: number;
    roles: { key: string; name: string; perms: string[] } | null;
  }[]) {
    if (!row.roles) continue;
    const list = rolesOf.get(String(row.person_id)) ?? [];
    list.push({ name: row.roles.name, all: row.roles.perms.includes("all") });
    rolesOf.set(String(row.person_id), list);
  }
  return {
    items: (m.data ?? []).map((r) => {
      const personId = r.person_id == null ? null : String(r.person_id);
      const card = personId ? cards.get(personId) : undefined;
      return {
        studentId: r.student_id,
        email: r.email,
        nickname: r.nickname,
        year: r.year,
        committee: mr.error
          ? r.role === "committee"
          : (rolesOf.get(personId ?? "") ?? []).some((x) => x.all),
        roles: (rolesOf.get(personId ?? "") ?? []).map((x) => x.name),
        slug: personId,
        labs: ((card?.labs as string[] | undefined) ?? ["hardware"]).filter(
          (l): l is Lab => l === "hardware" || l === "smc",
        ),
        isPublic: card ? Boolean(card.is_public) : false,
        leadTracks: Array.isArray(r.lead_tracks) ? r.lead_tracks : [],
        firstName: nameOf.get(personId ?? "")?.first_name ?? "",
        lastName: nameOf.get(personId ?? "")?.last_name ?? "",
        roomAccess: r.room_access !== false,
        loanBlocked: r.loan_blocked === true,
      };
    }),
  };
}
