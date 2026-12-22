import { isAllowedImage } from "@/lib/media";
import { getMember } from "@/lib/auth";
import {
  ADMIN_EVENT_COLUMNS,
  canManageEvent,
  cleanOwners,
  toOpenEvent,
  type EventAccess,
  type Answer,
  type EventResponse,
  type OpenEvent,
} from "@/lib/open-event-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// อีเวนต์และใบสมัครสำหรับหน้าจัดการของกรรมการ (/manage/events) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// เห็นเฉพาะอีเวนต์ที่จัดการได้ (canManageEvent) เพราะกฎของตารางให้สมาชิกทุกคนอ่านอีเวนต์ที่เผยแพร่แล้วด้วย
// สิทธิ์จริงอยู่ที่กฎของตาราง: ใบสมัครและไฟล์อ่านได้เฉพาะผู้ที่จัดการอีเวนต์นั้นได้ (0032_event_owners.sql)
// Mockup และโหมดตัวอย่างคืนข้อมูลสมมติจาก lib/dev-sample.ts

export type AdminEvent = OpenEvent & EventAccess & { responses: number };

type AdminRow = Parameters<typeof toOpenEvent>[0] & {
  owners?: unknown;
  shared?: boolean | null;
  event_responses?: unknown;
};
// เขียนเป็น string ธรรมดาให้สองแบบมีชนิดเดียวกัน (แบบหลังใช้เมื่อยังไม่ได้รัน 0032)
const SELECT_FULL: string = `${ADMIN_EVENT_COLUMNS}, event_responses(count)`;
const SELECT_OLD: string = `${ADMIN_EVENT_COLUMNS.replace(", owners, shared", "")}, event_responses(count)`;

const toAdmin = (r: AdminRow): AdminEvent => ({
  ...toOpenEvent(r, isAllowedImage),
  owners: cleanOwners(r.owners),
  // ยังไม่ได้รัน 0032: ไม่มีช่อง shared ทุกอันจึงเห็นเหมือนเดิม
  shared: r.shared !== false,
  responses: (r.event_responses as { count: number }[] | undefined)?.[0]?.count ?? 0,
});

// ข้อมูลสมมติ: ผู้รับผิดชอบเป็นตัวเองในมุมที่เลือก จึงเห็นทุกอันเหมือนเดิม
const toSample = (e: OpenEvent & { responses: number }): AdminEvent => ({
  ...e,
  owners: [],
  shared: true,
});

export async function getAdminEvents(): Promise<{
  items: AdminEvent[];
  error?: string;
}> {
  if (await sampleOn()) {
    const { sampleOpenEvents } = await import("@/lib/dev-sample");
    return { items: sampleOpenEvents().map(toSample) };
  }
  if (!hasSupabase) return { items: [] };
  const member = await getMember();
  if (!member) return { items: [] };
  const supabase = await createSupabaseServer();
  let res = await supabase
    .from("open_events")
    .select(SELECT_FULL)
    .order("created_at", { ascending: false });
  // ยังไม่ได้รัน 0032 (ไม่มีช่อง owners) อ่านแบบเดิม
  if (res.error?.code === "42703")
    res = await supabase
      .from("open_events")
      .select(SELECT_OLD)
      .order("created_at", { ascending: false });
  if (res.error) return { items: [], error: res.error.message };
  return {
    items: ((res.data ?? []) as unknown as AdminRow[])
      .map(toAdmin)
      .filter((e) => canManageEvent(member, e)),
  };
}

export async function getAdminEvent(id: string): Promise<AdminEvent | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  if (await sampleOn()) {
    const { sampleOpenEvents } = await import("@/lib/dev-sample");
    const ev = sampleOpenEvents().find((e) => e.id === id);
    return ev ? toSample(ev) : null;
  }
  if (!hasSupabase) return null;
  const member = await getMember();
  if (!member) return null;
  const supabase = await createSupabaseServer();
  let res = await supabase
    .from("open_events")
    .select(SELECT_FULL)
    .eq("id", id)
    .maybeSingle();
  if (res.error?.code === "42703")
    res = await supabase
      .from("open_events")
      .select(SELECT_OLD)
      .eq("id", id)
      .maybeSingle();
  if (!res.data) return null;
  const ev = toAdmin(res.data as unknown as AdminRow);
  return canManageEvent(member, ev) ? ev : null;
}

// ใบสมัครทั้งหมดของอีเวนต์ เก่าสุดก่อน (ลำดับเดียวกับไฟล์ Excel)
export async function getResponses(eventId: string): Promise<EventResponse[]> {
  if (await sampleOn()) {
    const { sampleEventResponses } = await import("@/lib/dev-sample");
    return sampleEventResponses(eventId);
  }
  if (!hasSupabase) return [];
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("event_responses")
    .select("id, answers, created_at, updated_at, email")
    .eq("event_id", eventId)
    .order("created_at");
  return (data ?? []).map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    email: r.email ?? undefined,
    updatedAt: r.updated_at ?? undefined,
    answers: cleanAnswers(r.answers),
  }));
}

// คำตอบอ่านแบบไม่เชื่อ: เก็บเฉพาะข้อความ และไฟล์ที่ path อยู่ในรูปแบบที่เว็บสร้าง
export function cleanAnswers(raw: unknown): Record<string, Answer> {
  const out: Record<string, Answer> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string") out[k] = v;
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.path === "string" && APPLICATION_PATH.test(o.path))
        out[k] = { path: o.path, name: typeof o.name === "string" ? o.name : "" };
    }
  }
  return out;
}

export const APPLICATION_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;
