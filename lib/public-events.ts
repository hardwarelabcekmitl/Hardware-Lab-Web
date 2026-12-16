import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { isAllowedImage } from "@/lib/media";
import {
  EVENT_COLUMNS,
  isAccepting,
  toOpenEvent,
  type OpenEvent,
} from "@/lib/open-event-format";
import { SUPABASE_KEY as key, SUPABASE_URL as url } from "@/lib/supabase/env";
import { dateParts } from "@/lib/thai-date";

// อีเวนต์ที่แล็บเปิดรับสมัคร สำหรับหน้าสาธารณะ /events ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// ไม่เกี่ยวกับตาราง events และ lib/events.ts ซึ่งเป็นปฏิทินภายในของสมาชิก
// อ่านด้วยสิทธิ์คนนอก (เห็นเฉพาะ is_public) ติดป้าย cache PUBLIC_EVENTS_TAG หน้าจัดการอีเวนต์ล้างป้ายนี้หลังบันทึก
// หน้าสาธารณะไม่ใช้ข้อมูลสมมติ เพราะ cache ใช้ร่วมกันทุกคน ถ้ายังไม่ได้รัน 0016 หรือเรียกไม่สำเร็จ จะได้รายการว่าง
export const PUBLIC_EVENTS_TAG = "public-events";

const all = cache(async (): Promise<OpenEvent[]> => {
  if (!url || !key) return [];
  const db = createClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          next: { revalidate: 300, tags: [PUBLIC_EVENTS_TAG] },
        }),
    },
  });
  const { data, error } = await db
    .from("open_events")
    .select(EVENT_COLUMNS)
    .eq("is_public", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("[public-events]", error.message);
    return [];
  }
  return (data ?? []).map((r) => toOpenEvent(r, isAllowedImage));
});

// รายการที่ยังเปิดรับ เรียงตามวันปิดรับที่ใกล้ที่สุดก่อน รายการที่ไม่มีวันปิดอยู่ท้าย
export async function getOpenEvents(): Promise<OpenEvent[]> {
  const now = Date.now();
  const far = Number.MAX_SAFE_INTEGER;
  return (await all())
    .filter((e) => isAccepting(e, now))
    .sort(
      (a, b) =>
        (a.closesAt ? Date.parse(a.closesAt) : far) -
        (b.closesAt ? Date.parse(b.closesAt) : far),
    );
}

// อีเวนต์หนึ่งรายการ รวมที่ปิดรับแล้ว (หน้ารายละเอียดยังเปิดได้และบอกว่าปิดรับแล้ว)
export async function getPublicEvent(slug: string) {
  return (await all()).find((e) => e.slug === slug) ?? null;
}

// "ปิดรับ 31 ม.ค. 2570"
export function closesLabel(closesAt?: string) {
  if (!closesAt) return null;
  const d = dateParts(closesAt);
  return `ปิดรับ ${d.short} ${d.year}`;
}
