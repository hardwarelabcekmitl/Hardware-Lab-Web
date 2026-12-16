import { cleanPerms } from "@/lib/permissions";
import type { Role } from "@/lib/role-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

const rank = (k: string) => (k === "committee" ? 0 : k === "member" ? 1 : 2);

// role ทั้งหมดพร้อมสมาชิกใน role สำหรับหน้า /manage/roles (0020_roles.sql)
// สมาชิกทุกคนอ่านได้ตามกฎของตาราง แต่หน้านี้เปิดเฉพาะกรรมการ
export async function getRoles(): Promise<{ roles: Role[]; error?: string }> {
  if (await sampleOn()) {
    const { sampleRoles } = await import("@/lib/dev-sample");
    return { roles: await sampleRoles() };
  }
  if (!hasSupabase) return { roles: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("roles")
    .select("*, member_roles(person_id, granted_by, granted_at)")
    .order("created_at");
  if (error) return { roles: [], error: error.message };
  return {
    // role พื้นฐานขึ้นก่อน: กรรมการ แล้วสมาชิก
    roles: [...(data ?? [])].sort((a, b) => rank(a.key) - rank(b.key)).map((r) => ({
      key: String(r.key),
      name: String(r.name ?? ""),
      description: String(r.description ?? ""),
      perms: cleanPerms(r.perms),
      builtin: r.builtin === true,
      members: (r.member_roles ?? []).map(
        (m: { person_id: number; granted_by: number | null; granted_at: string }) => ({
          id: String(m.person_id),
          grantedBy: m.granted_by == null ? null : String(m.granted_by),
          grantedAt: m.granted_at,
        }),
      ),
    })),
  };
}
