"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { MAX_LOAN_PHOTOS } from "@/lib/inventory-format";
import { isAllowedImage } from "@/lib/media";
import { createSupabaseServer } from "@/lib/supabase/server";

// ยืม เบิก อนุมัติ ยืมต่อ และรับคืนอุปกรณ์ ทุกอย่างทำผ่านฟังก์ชันในฐานข้อมูล (0027) ซึ่งเป็นที่เดียวที่ถือกติกา
// ที่นี่ตรวจรูปแบบของค่าที่รับมา และแปลข้อผิดพลาดให้อ่านรู้เรื่อง
const MIGRATION = "0027_inventory_loans.sql";
type Result = { error?: string };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result => {
  // P0001 = ข้อความจากกติกาในฐานข้อมูล แสดงตรง ๆ ได้
  if (error.code === "P0001") return { error: error.message };
  if (error.code === "PGRST202")
    return {
      error: `ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน ${MIGRATION} ใน Supabase ก่อน`,
    };
  return { error: dbMessage(prefix, error, MIGRATION) };
};
const refresh = () => {
  revalidatePath("/inventory", "layout");
  revalidatePath("/home");
  revalidatePath("/manage/inventory");
};
const text = (v: unknown, n: number) =>
  String(v ?? "")
    .trim()
    .slice(0, n);
const id = (v: unknown) =>
  Number.isInteger(v) && (v as number) > 0 ? (v as number) : null;
// รูปต้องอยู่ในที่เก็บของแล็บ ฐานข้อมูลตรวจซ้ำอีกชั้น
const photos = (v: unknown): string[] | null => {
  const list = Array.isArray(v) ? v : [];
  return list.length <= MAX_LOAN_PHOTOS &&
    list.every((p) => typeof p === "string" && isAllowedImage(p))
    ? (list as string[])
    : null;
};

export async function requestLoan(input: {
  itemId: number;
  qty: number;
  projectId: number | null;
  purpose: string;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personId) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  const item = id(input.itemId);
  const qty = id(input.qty);
  if (!item) return { error: "ไม่พบอุปกรณ์นี้" };
  if (!qty) return { error: "ใส่จำนวนเป็นเลขจำนวนเต็มตั้งแต่ 1" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_request", {
    p_item: item,
    p_qty: qty,
    p_project: id(input.projectId),
    p_purpose: text(input.purpose, 300),
  });
  if (error) return fail("ส่งคำขอไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function cancelLoan(loanId: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await getMember())) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_cancel", { p_id: loanId });
  if (error) return fail("ยกเลิกไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function renewLoan(loanId: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await getMember())) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_renew", { p_id: loanId });
  if (error) return fail("ยืมต่อไม่สำเร็จ", error);
  refresh();
  return {};
}

// อนุมัติและส่งมอบ หรือไม่ให้ยืม ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503 และไม่ใช่ผู้ขอเอง
export async function decideLoan(input: {
  loanId: number;
  approve: boolean;
  note: string;
  photos: string[];
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.roomAccess) return { error: "ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503" };
  const list = photos(input.photos);
  if (!list)
    return { error: `แนบรูปได้ไม่เกิน ${MAX_LOAN_PHOTOS} รูป และต้องอัปโหลดจากหน้านี้` };
  if (!input.approve && text(input.note, 300).length < 3)
    return { error: "ใส่เหตุผลที่ไม่อนุมัติ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_decide", {
    p_id: input.loanId,
    p_approve: Boolean(input.approve),
    p_note: text(input.note, 300),
    p_photos: list,
  });
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function returnLoan(input: {
  loanId: number;
  qty: number;
  damaged: boolean;
  note: string;
  photos: string[];
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.roomAccess) return { error: "ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503" };
  const list = photos(input.photos);
  if (!list)
    return { error: `แนบรูปได้ไม่เกิน ${MAX_LOAN_PHOTOS} รูป และต้องอัปโหลดจากหน้านี้` };
  if (!Number.isInteger(input.qty) || input.qty < 0)
    return { error: "ใส่จำนวนที่คืนเป็นเลขจำนวนเต็ม" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_return", {
    p_id: input.loanId,
    p_qty: input.qty,
    p_damaged: Boolean(input.damaged),
    p_note: text(input.note, 300),
    p_photos: list,
  });
  if (error) return fail("บันทึกรับคืนไม่สำเร็จ", error);
  refresh();
  return {};
}

// บันทึกการยืมของผู้ที่ไม่ใช่สมาชิก ผู้บันทึกคือคนที่ส่งมอบของ
export async function recordExternalLoan(input: {
  itemId: number;
  qty: number;
  name: string;
  studentId: string;
  contact: string;
  cardHeld: boolean;
  projectId: number | null;
  purpose: string;
  photos: string[];
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.roomAccess) return { error: "ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503" };
  const item = id(input.itemId);
  const qty = id(input.qty);
  if (!item) return { error: "เลือกอุปกรณ์" };
  if (!qty) return { error: "ใส่จำนวนเป็นเลขจำนวนเต็มตั้งแต่ 1" };
  if (text(input.name, 80).length < 2) return { error: "ใส่ชื่อผู้ยืม" };
  if (!/^\d{8}$/.test(String(input.studentId ?? "")))
    return { error: "รหัสนักศึกษาต้องเป็นตัวเลข 8 หลัก" };
  if (text(input.contact, 120).length < 3) return { error: "ใส่ช่องทางติดต่อ" };
  const list = photos(input.photos);
  if (!list)
    return { error: `แนบรูปได้ไม่เกิน ${MAX_LOAN_PHOTOS} รูป และต้องอัปโหลดจากหน้านี้` };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("loan_external", {
    p_item: item,
    p_qty: qty,
    p_name: text(input.name, 80),
    p_student_id: input.studentId,
    p_contact: text(input.contact, 120),
    p_card_held: Boolean(input.cardHeld),
    p_project: id(input.projectId),
    p_purpose: text(input.purpose, 300),
    p_photos: list,
  });
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  refresh();
  return {};
}
