import { isAllowedImage } from "@/lib/media";
import {
  EVENT_COLUMNS,
  toOpenEvent,
  type Answer,
  type EventResponse,
  type OpenEvent,
} from "@/lib/open-event-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// อีเวนต์และใบสมัครสำหรับหน้าจัดการของกรรมการ (/manage/events) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// สิทธิ์จริงอยู่ที่กฎของตาราง: ใบสมัครอ่านได้เฉพาะกรรมการ (0016_open_events.sql)
// Mockup และโหมดตัวอย่างคืนข้อมูลสมมติจาก lib/dev-sample.ts

export type AdminEvent = OpenEvent & { responses: number };

export async function getAdminEvents(): Promise<{
  items: AdminEvent[];
  error?: string;
}> {
  if (await sampleOn()) {
    const { sampleOpenEvents } = await import("@/lib/dev-sample");
    return { items: sampleOpenEvents() };
  }
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("open_events")
    .select(`${EVENT_COLUMNS}, event_responses(count)`)
    .order("created_at", { ascending: false });
  if (error) return { items: [], error: error.message };
  return {
    items: (data ?? []).map((r) => ({
      ...toOpenEvent(r, isAllowedImage),
      responses:
        (r.event_responses as unknown as { count: number }[])?.[0]?.count ?? 0,
    })),
  };
}

export async function getAdminEvent(id: string): Promise<AdminEvent | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  if (await sampleOn()) {
    const { sampleOpenEvents } = await import("@/lib/dev-sample");
    return sampleOpenEvents().find((e) => e.id === id) ?? null;
  }
  if (!hasSupabase) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("open_events")
    .select(`${EVENT_COLUMNS}, event_responses(count)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    ...toOpenEvent(data, isAllowedImage),
    responses:
      (data.event_responses as unknown as { count: number }[])?.[0]?.count ?? 0,
  };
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
