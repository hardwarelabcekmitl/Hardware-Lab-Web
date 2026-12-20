"use server";

import { revalidatePath } from "next/cache";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { isAllowedImage } from "@/lib/media";
import {
  isClosed,
  isReportKind,
  isReportStatus,
  REPORT_LIMIT,
  type ReportKind,
  type ReportStatus,
} from "@/lib/report-format";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// แจ้งปัญหาและข้อเสนอแนะ สิทธิ์จริงอยู่ที่กฎของตาราง reports (0030) ไฟล์นี้ตรวจค่าที่รับจากเบราว์เซอร์อีกรอบ
const MIGRATION = "0030_reports.sql";
type Result = { error?: string };

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function createReport(input: {
  kind: ReportKind;
  page: string;
  detail: string;
  photos: string[];
  agent: string;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId)
    return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  if (!isReportKind(input.kind)) return { error: "เลือกชนิดของเรื่องที่แจ้ง" };
  const detail = text(input.detail, REPORT_LIMIT.detail);
  if (detail.length < REPORT_LIMIT.detailMin)
    return { error: "เล่าสิ่งที่เกิดขึ้นอีกสักนิด" };
  const photos = Array.isArray(input.photos) ? input.photos : [];
  if (
    photos.length > REPORT_LIMIT.photos ||
    !photos.every((p) => typeof p === "string" && isAllowedImage(p))
  )
    return { error: "รูปที่แนบใช้ไม่ได้ ลองแนบใหม่" };
  // รับเฉพาะทางภายในเว็บ กันลิงก์ภายนอกถูกแสดงเป็นลิงก์ในรายการ
  const page = text(input.page, REPORT_LIMIT.page);
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("reports").insert({
    person_id: Number(member.personId),
    kind: input.kind,
    page: /^\/[^\s]*$/.test(page) ? page : "",
    detail,
    photos,
    agent: text(input.agent, REPORT_LIMIT.agent),
  });
  if (error) return { error: dbMessage("ส่งไม่สำเร็จ", error, MIGRATION) };
  revalidatePath("/report");
  return {};
}

// กรรมการเปลี่ยนสถานะและตอบ
export async function updateReport(
  id: number,
  input: { status: ReportStatus; reply: string },
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!isCommittee(await getMember())) return { error: "ทำได้เฉพาะกรรมการ" };
  if (!Number.isInteger(id) || !isReportStatus(input.status))
    return { error: "เลือกสถานะ" };
  const now = new Date().toISOString();
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("reports")
    .update({
      status: input.status,
      reply: text(input.reply, REPORT_LIMIT.reply),
      updated_at: now,
      closed_at: isClosed(input.status) ? now : null,
    })
    .eq("id", id)
    .select("id");
  if (error) return { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION) };
  if (!data?.length) return { error: "ไม่พบรายการนี้ หรือถูกลบไปแล้ว" };
  revalidatePath("/report");
  return {};
}

// คนแจ้งลบรายการของตัวเองที่ยังรอตรวจ กรรมการลบได้ทุกรายการ กฎของตารางเป็นตัวตัดสิน
export async function deleteReport(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await getMember())) return { error: "ต้องเข้าสู่ระบบก่อน" };
  if (!Number.isInteger(id)) return { error: "ไม่พบรายการนี้" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("reports")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return { error: dbMessage("ลบไม่สำเร็จ", error, MIGRATION) };
  if (!data?.length)
    return { error: "ลบไม่ได้ รายการนี้มีกรรมการรับเรื่องแล้ว หรือถูกลบไปแล้ว" };
  revalidatePath("/report");
  return {};
}
