"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import {
  PROJECT_KIND,
  PROJECT_LIMITS as L,
  PROJECT_STATUS,
  type ProjectLink,
} from "@/lib/project-format";
import { createSupabaseServer } from "@/lib/supabase/server";

// งานของแล็บ: เสนองาน แก้ เปลี่ยนสถานะ ลบ เข้าร่วม ออก และจัดทีม
// สิทธิ์จริงอยู่ที่กฎของตาราง (0012): หัวหน้างานกับกรรมการแก้งานและจัดทีมได้ สมาชิกทุกคนเข้าร่วมและออกเองได้
const MIGRATION = "0012_catalog_roles_calendar_projects.sql";
type Result = { error?: string; id?: number };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result => ({ error: dbMessage(prefix, error, MIGRATION) });
const refresh = (id?: number) => {
  revalidatePath("/projects");
  if (id) revalidatePath(`/projects/${id}`);
  revalidatePath("/calendar");
  revalidatePath("/showcase");
  revalidatePath("/home");
};

export type ProjectInput = {
  title: string;
  kind: string;
  status: string;
  summary: string;
  detail: string;
  partner: string;
  due: string; // YYYY-MM-DD หรือว่าง
  links: ProjectLink[];
};

function toRow(input: ProjectInput) {
  const text = (v: unknown, n: number) =>
    String(v ?? "")
      .replace(/\r/g, "")
      .trim()
      .slice(0, n);
  const title = text(input.title, L.title);
  if (title.length < 3) return { error: "ตั้งชื่องานอย่างน้อย 3 ตัวอักษร" };
  if (!(input.kind in PROJECT_KIND)) return { error: "เลือกชนิดของงาน" };
  if (!(input.status in PROJECT_STATUS)) return { error: "เลือกสถานะ" };
  if (input.due && !/^\d{4}-\d{2}-\d{2}$/.test(input.due))
    return { error: "วันกำหนดส่งไม่ถูกต้อง" };
  const links: ProjectLink[] = [];
  for (const l of Array.isArray(input.links)
    ? input.links.slice(0, L.links)
    : []) {
    const raw = text(l?.url, 300);
    if (!raw) continue;
    try {
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      links.push({
        label: text(l?.label, 60) || u.hostname.replace(/^www\./, ""),
        url: u.toString(),
      });
    } catch {
      return { error: `ลิงก์ "${raw}" ใช้ไม่ได้` };
    }
  }
  return {
    row: {
      title,
      kind: input.kind,
      status: input.status,
      summary: text(input.summary, L.summary),
      detail: text(input.detail, L.detail),
      partner: text(input.partner, L.partner),
      due: input.due || null,
      links,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function createProject(input: ProjectInput): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const parsed = toRow(input);
  if ("error" in parsed) return { error: parsed.error };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...parsed.row, lead_id: Number(member.personId) })
    .select("id")
    .single();
  if (error) return fail("เสนองานไม่สำเร็จ", error);
  refresh();
  return { id: data.id };
}

export async function updateProject(
  id: number,
  input: ProjectInput,
  lead?: string,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const parsed = toRow(input);
  if ("error" in parsed) return { error: parsed.error };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("projects")
    .update(lead ? { ...parsed.row, lead_id: Number(lead) } : parsed.row)
    .eq("id", id)
    .select("id");
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  if (!data?.length) return { error: "แก้ได้เฉพาะหัวหน้างานหรือกรรมการ" };
  refresh(id);
  return { id };
}

export async function setProjectStatus(
  id: number,
  status: string,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  if (!(status in PROJECT_STATUS)) return { error: "เลือกสถานะ" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("projects")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return fail("เปลี่ยนสถานะไม่สำเร็จ", error);
  if (!data?.length) return { error: "เปลี่ยนได้เฉพาะหัวหน้างานหรือกรรมการ" };
  refresh(id);
  return { id };
}

export async function deleteProject(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return fail("ลบไม่สำเร็จ", error);
  if (!data?.length) return { error: "ลบได้เฉพาะหัวหน้างานหรือกรรมการ" };
  refresh();
  return {};
}

// เข้าร่วมงานเอง (slug ไม่ระบุ) หรือหัวหน้างานเพิ่มคนเข้าทีม และตั้งหน้าที่ของคนในทีม
export async function setProjectMember(
  id: number,
  opts: { slug?: string; role?: string },
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("project_people").upsert({
    project_id: id,
    person_id: Number(opts.slug ?? member.personId),
    role: String(opts.role ?? "")
      .trim()
      .slice(0, L.role),
  });
  if (error) return fail("เพิ่มเข้าทีมไม่สำเร็จ", error);
  refresh(id);
  return { id };
}

export async function removeProjectMember(
  id: number,
  slug?: string,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("project_people")
    .delete()
    .eq("project_id", id)
    .eq("person_id", Number(slug ?? member.personId));
  if (error) return fail("นำออกจากทีมไม่สำเร็จ", error);
  refresh(id);
  return { id };
}
