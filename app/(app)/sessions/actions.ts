"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import { courseByCode } from "@/lib/courses";
import { SKILLS } from "@/lib/data";
import { dbMessage } from "@/lib/db-error";
import { createSupabaseServer } from "@/lib/supabase/server";

// เปิด ยกเลิก ลงชื่อ ถอนชื่อ และเช็กชื่อรอบสอน
// กฎที่สำคัญอยู่ในฐานข้อมูลด้วย (0009): ที่นั่งไม่เกิน ลงชื่อรอบที่เริ่มแล้วไม่ได้ เช็กชื่อได้เฉพาะคนสอนหรือกรรมการ
const MIGRATION = "0009_profiles_sessions.sql";
type Result = { error?: string };

const done = () => {
  revalidatePath("/sessions");
  revalidatePath("/home");
};
// ข้อความจาก raise exception ในฐานข้อมูลเป็นภาษาไทยอยู่แล้ว ส่งต่อได้ตรง ๆ
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result =>
  error.code === "P0001"
    ? { error: error.message }
    : { error: dbMessage(prefix, error, MIGRATION) };

export type SessionInput = {
  title: string;
  topic: string; // '' = เรื่องอื่น
  detail: string;
  date: string; // YYYY-MM-DD เวลาไทย
  time: string; // HH:MM
  minutes: number;
  place: string;
  seats: number;
  host?: string; // กรรมการเปิดรอบแทนคนอื่นได้
};

export async function createSession(input: SessionInput): Promise<Result> {
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const title = String(input.title ?? "")
    .trim()
    .slice(0, 100);
  if (title.length < 3) return { error: "ตั้งชื่อรอบอย่างน้อย 3 ตัวอักษร" };
  const topic = String(input.topic ?? "");
  const [kind, id] = topic.split(":");
  const validTopic =
    (kind === "skill" && SKILLS.some((s) => s.id === id)) ||
    (kind === "course" && Boolean(courseByCode(id)));
  if (topic && !validTopic) return { error: "เลือกเรื่องจากรายการ" };
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    !/^\d{2}:\d{2}$/.test(input.time)
  )
    return { error: "ใส่วันและเวลาให้ครบ" };
  const starts = new Date(`${input.date}T${input.time}:00+07:00`);
  if (Number.isNaN(starts.getTime())) return { error: "วันหรือเวลาไม่ถูกต้อง" };
  if (starts.getTime() < Date.now()) return { error: "เวลาเริ่มต้องอยู่ในอนาคต" };
  const minutes = Math.round(Number(input.minutes));
  if (!(minutes >= 15 && minutes <= 600))
    return { error: "ความยาวต้องอยู่ระหว่าง 15 นาทีถึง 10 ชั่วโมง" };
  const seats = Math.round(Number(input.seats));
  if (!(seats >= 1 && seats <= 100))
    return { error: "จำนวนที่นั่งต้องอยู่ระหว่าง 1 ถึง 100" };
  const host =
    member.role === "committee" && input.host ? input.host : member.personSlug;

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("sessions").insert({
    title,
    topic: topic || null,
    detail: String(input.detail ?? "")
      .trim()
      .slice(0, 1500),
    starts_at: starts.toISOString(),
    minutes,
    place: String(input.place ?? "")
      .trim()
      .slice(0, 120),
    seats,
    host_slug: host,
  });
  if (error) return fail("เปิดรอบไม่สำเร็จ", error);
  done();
  return {};
}

export async function cancelSession(id: number): Promise<Result> {
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("sessions")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select("id");
  if (error) return fail("ยกเลิกไม่สำเร็จ", error);
  if (!data?.length) return { error: "ยกเลิกได้เฉพาะคนสอนหรือกรรมการ" };
  done();
  return {};
}

export async function joinSession(id: number): Promise<Result> {
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("session_people")
    .insert({ session_id: id, person_slug: member.personSlug });
  if (error) return error.code === "23505" ? {} : fail("ลงชื่อไม่สำเร็จ", error);
  done();
  return {};
}

export async function leaveSession(id: number): Promise<Result> {
  const member = await getMember();
  if (!member?.personSlug) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("session_people")
    .delete()
    .eq("session_id", id)
    .eq("person_slug", member.personSlug);
  if (error) return fail("ถอนชื่อไม่สำเร็จ", error);
  done();
  return {};
}

export async function markAttendance(
  id: number,
  person: string,
  attended: boolean,
): Promise<Result> {
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("mark_attendance", {
    p_session: id,
    p_person: person,
    p_attended: attended,
  });
  if (error) return fail("เช็กชื่อไม่สำเร็จ", error);
  done();
  revalidatePath("/members", "layout");
  return {};
}
