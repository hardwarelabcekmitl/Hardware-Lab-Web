import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import {
  PROJECT_KIND,
  PROJECT_STATUS,
  type Project,
  type ProjectKind,
  type ProjectLink,
  type ProjectStatus,
} from "@/lib/project-format";
import { sampleProjects } from "@/lib/dev-sample";

// อ่านงานของแล็บ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
type Row = {
  id: number;
  title: string;
  kind: string;
  status: string;
  summary: string;
  detail: string;
  partner: string;
  lead_id: number;
  due: string | null;
  links: unknown;
  updated_at: string;
  project_people: { person_id: number; role: string }[] | null;
};

const toProject = (r: Row): Project => ({
  id: r.id,
  title: r.title,
  kind: (r.kind in PROJECT_KIND ? r.kind : "internal") as ProjectKind,
  status: (r.status in PROJECT_STATUS ? r.status : "idea") as ProjectStatus,
  summary: r.summary,
  detail: r.detail,
  partner: r.partner,
  lead: String(r.lead_id),
  due: r.due,
  // ตรวจซ้ำตอนอ่าน: หัวหน้างานเขียนตารางตรงผ่าน API ได้ แสดงเฉพาะลิงก์ http(s)
  links: (Array.isArray(r.links) ? r.links : []).filter(
    (l): l is ProjectLink =>
      typeof l?.url === "string" &&
      /^https?:\/\//i.test(l.url) &&
      typeof l?.label === "string",
  ),
  people: (r.project_people ?? []).map((p) => ({
    slug: String(p.person_id),
    role: p.role,
  })),
  updatedAt: r.updated_at,
});

// now = เวลาตอนอ่าน ส่งต่อให้หน้าจอใช้ตัดสินว่างานไหนเลยกำหนด เซิร์ฟเวอร์กับเบราว์เซอร์จึงเห็นตรงกัน
export async function getProjects(): Promise<{
  items: Project[];
  now: number;
  error?: string;
}> {
  const now = Date.now();
  if (await sampleOn()) return { items: await sampleProjects(), now };
  if (!hasSupabase) return { items: [], now };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("projects")
    .select("*, project_people(person_id, role)")
    .order("updated_at", { ascending: false })
    .limit(300);
  if (error) {
    console.warn("[projects] อ่านไม่ได้ (รัน 0012 แล้วหรือยัง):", error.message);
    return { items: [], now, error: error.message };
  }
  return { items: ((data ?? []) as Row[]).map(toProject), now };
}

export async function getProject(
  id: number,
): Promise<{ project: Project | null; now: number }> {
  const { items, now } = await getProjects();
  return { project: items.find((p) => p.id === id) ?? null, now };
}
