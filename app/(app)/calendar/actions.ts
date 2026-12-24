"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { EVENT_KIND } from "@/lib/event-format";
import { createSupabaseServer } from "@/lib/supabase/server";
import { fromBangkok } from "@/lib/thai-date";

// เพิ่ม แก้ และลบกิจกรรมในปฏิทินแล็บ ทำได้เฉพาะกรรมการ (กฎของตาราง events ใน 0012 บังคับอีกชั้น)
const MIGRATION = "0012_catalog_roles_calendar_projects.sql";
type Result = { error?: string };
export type EventInput = {
  id?: number;
  title: string;
  kind: string;
  allDay: boolean;
  date: string; // YYYY-MM-DD เวลาไทย
  time: string; // HH:MM
  endDate: string; // ว่าง = วันเดียวกับวันเริ่ม
  endTime: string; // ว่าง = ไม่ระบุเวลาจบ
  place: string;
  detail: string;
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export async function saveEvent(input: EventInput): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !isCommittee(member))
    return { error: "เพิ่มและแก้ปฏิทินได้เฉพาะกรรมการ" };
  const title = String(input.title ?? "")
    .trim()
    .slice(0, 100);
  if (title.length < 2) return { error: "ใส่ชื่อกิจกรรม" };
  if (!(input.kind in EVENT_KIND)) return { error: "เลือกชนิดของกิจกรรม" };
  if (!DATE.test(input.date)) return { error: "ใส่วันที่" };
  const allDay = Boolean(input.allDay);
  if (!allDay && !TIME.test(input.time))
    return { error: "ใส่เวลาเริ่ม หรือเลือกทั้งวัน" };
  const start = fromBangkok(input.date, allDay ? "00:00" : input.time);
  if (Number.isNaN(start.getTime())) return { error: "วันหรือเวลาไม่ถูกต้อง" };

  let end: Date | null = null;
  const endDate = DATE.test(input.endDate) ? input.endDate : "";
  if (allDay) {
    // งานทั้งวันหลายวัน: เก็บเวลาจบเป็นเวลาเดียวกันของวันสุดท้าย
    if (endDate && endDate !== input.date) end = fromBangkok(endDate, "00:00");
  } else if (TIME.test(input.endTime)) {
    end = fromBangkok(endDate || input.date, input.endTime);
  }
  if (end && (Number.isNaN(end.getTime()) || end < start))
    return { error: "เวลาจบต้องอยู่หลังเวลาเริ่ม" };

  const row = {
    title,
    kind: input.kind,
    starts_at: start.toISOString(),
    ends_at: end ? end.toISOString() : null,
    all_day: allDay,
    place: String(input.place ?? "")
      .trim()
      .slice(0, 120),
    detail: String(input.detail ?? "")
      .trim()
      .slice(0, 1500),
  };
  const supabase = await createSupabaseServer();
  const { error } = input.id
    ? await supabase.from("events").update(row).eq("id", input.id)
    : await supabase
        .from("events")
        .insert({ ...row, created_by: member.personId ? Number(member.personId) : null });
  if (error) return { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION, true) };
  revalidatePath("/calendar");
  revalidatePath("/home");
  return {};
}

export async function deleteEvent(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!isCommittee(member)) return { error: "ลบได้เฉพาะกรรมการ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) return { error: dbMessage("ลบไม่สำเร็จ", error, MIGRATION, true) };
  revalidatePath("/calendar");
  revalidatePath("/home");
  return {};
}
