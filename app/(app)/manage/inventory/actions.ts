"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dbMessage } from "@/lib/db-error";
import {
  CODE_RE,
  LOAN_LIMITS,
  LOCATION_RE,
  type ImportRow,
  type InvItem,
} from "@/lib/inventory-format";
import { createSupabaseServer } from "@/lib/supabase/server";

// กรรมการจัดการทะเบียนอุปกรณ์ ตำแหน่งจัดเก็บ และค่าของการยืม สิทธิ์จริงอยู่ที่กฎของตาราง (0027)
const MIGRATION = "0027_inventory_loans.sql";
type Result = { error?: string; count?: number };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result => {
  if (error.code === "23505") return { error: "รหัสนี้มีอยู่แล้ว ใช้รหัสอื่น" };
  if (error.code === "23503")
    return {
      error: "ลบไม่ได้เพราะมีประวัติการยืมของรายการนี้ ให้ตั้งสถานะเป็นเลิกใช้แทน",
    };
  return { error: dbMessage(prefix, error, MIGRATION, true) };
};
const refresh = () => {
  revalidatePath("/inventory", "layout");
  revalidatePath("/manage/inventory");
};
const committee = async () =>
  can((await getMember())?.perms, "inventory.manage");
const DENIED = {
  error: "ทำได้เฉพาะกรรมการ และสมาชิกที่มีสิทธิ์จัดการทะเบียนอุปกรณ์",
};
const text = (v: unknown, n: number) =>
  String(v ?? "")
    .trim()
    .slice(0, n);

function toRow(input: Omit<InvItem, "id">) {
  const name = text(input.name, 120);
  if (!name) return { error: "ใส่ชื่ออุปกรณ์" };
  const code = text(input.code, 32);
  if (code && !CODE_RE.test(code))
    return { error: "รหัสใช้ได้เฉพาะ A-Z 0-9 และ . _ / - ไม่เกิน 32 ตัว" };
  const location = text(input.location, 24);
  if (location && !LOCATION_RE.test(location))
    return { error: "รหัสตำแหน่งใช้ได้เฉพาะ A-Z 0-9 และ . _ / -" };
  if (!Number.isInteger(input.qty) || input.qty < 0 || input.qty > 100000)
    return { error: "จำนวนต้องเป็นเลขจำนวนเต็มตั้งแต่ 0" };
  return {
    row: {
      code: code || null,
      name,
      category: text(input.category, 40),
      kind: input.kind === "consumable" ? "consumable" : "tool",
      qty: input.qty,
      unit: text(input.unit, 12) || "ชิ้น",
      location: location || null,
      status:
        input.status === "repair" || input.status === "retired"
          ? input.status
          : "ok",
      outsiders_ok: input.outsidersOk !== false,
      in_room_only: input.inRoomOnly === true,
      note: text(input.note, 300),
      updated_at: new Date().toISOString(),
    },
  };
}

// ตำแหน่งที่ยังไม่มีในตาราง สร้างให้ก่อน (ชื่อว่างไว้ กรรมการเติมทีหลัง)
async function ensureLocations(
  supabase: Awaited<ReturnType<typeof createSupabaseServer>>,
  codes: (string | null)[],
) {
  const list = [...new Set(codes.filter((c): c is string => Boolean(c)))];
  if (!list.length) return null;
  const { error } = await supabase.from("inv_locations").upsert(
    list.map((code) => ({ code })),
    { onConflict: "code", ignoreDuplicates: true },
  );
  return error;
}

export async function saveItem(
  itemId: number | null,
  input: Omit<InvItem, "id">,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await committee())) return DENIED;
  const r = toRow(input);
  if ("error" in r) return { error: r.error };
  const supabase = await createSupabaseServer();
  const locError = await ensureLocations(supabase, [r.row.location]);
  if (locError) return fail("บันทึกตำแหน่งไม่สำเร็จ", locError);
  const { error } =
    itemId === null
      ? await supabase.from("inv_items").insert(r.row)
      : await supabase.from("inv_items").update(r.row).eq("id", itemId);
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function deleteItem(itemId: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await committee())) return DENIED;
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("inv_items").delete().eq("id", itemId);
  if (error) return fail("ลบไม่สำเร็จ", error);
  refresh();
  return {};
}

// นำเข้าจาก CSV: แถวที่มีรหัสตรงกับของเดิมจะถูกแก้ทับ แถวที่ไม่มีรหัสถูกเพิ่มใหม่ทุกครั้ง
export async function importItems(rows: ImportRow[]): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await committee())) return DENIED;
  if (!Array.isArray(rows) || !rows.length) return { error: "ไม่มีแถวให้นำเข้า" };
  if (rows.length > 2000) return { error: "นำเข้าได้ครั้งละไม่เกิน 2,000 แถว" };
  const clean = [];
  for (const [i, raw] of rows.entries()) {
    const r = toRow(raw);
    if ("error" in r) return { error: `แถว ${i + 2}: ${r.error}` };
    clean.push(r.row);
  }
  const codes = clean.map((r) => r.code).filter(Boolean);
  if (new Set(codes).size !== codes.length)
    return { error: "ในไฟล์มีรหัสซ้ำกัน แก้ให้ไม่ซ้ำก่อนนำเข้า" };
  const supabase = await createSupabaseServer();
  const locError = await ensureLocations(
    supabase,
    clean.map((r) => r.location),
  );
  if (locError) return fail("บันทึกตำแหน่งไม่สำเร็จ", locError);
  const withCode = clean.filter((r) => r.code);
  const noCode = clean.filter((r) => !r.code);
  if (withCode.length) {
    const { error } = await supabase
      .from("inv_items")
      .upsert(withCode, { onConflict: "code" });
    if (error) return fail("นำเข้าไม่สำเร็จ", error);
  }
  if (noCode.length) {
    const { error } = await supabase.from("inv_items").insert(noCode);
    if (error) return fail("นำเข้าไม่สำเร็จ", error);
  }
  refresh();
  return { count: clean.length };
}

export async function saveLocation(input: {
  code: string;
  name: string;
  parent: string | null;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await committee())) return DENIED;
  const code = text(input.code, 24);
  if (!LOCATION_RE.test(code))
    return { error: "รหัสตำแหน่งใช้ได้เฉพาะ A-Z 0-9 และ . _ / - ไม่เกิน 24 ตัว" };
  const parent = text(input.parent, 24) || null;
  if (parent === code) return { error: "ตำแหน่งอยู่ในตัวเองไม่ได้" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("inv_locations")
    .upsert(
      { code, name: text(input.name, 80), parent },
      { onConflict: "code" },
    );
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  refresh();
  return {};
}

// ลบตำแหน่ง: อุปกรณ์ที่เคยอยู่ตำแหน่งนี้จะกลายเป็นยังไม่ระบุตำแหน่ง
export async function deleteLocation(code: string): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  if (!(await committee())) return DENIED;
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("inv_locations")
    .delete()
    .eq("code", code);
  if (error) return fail("ลบไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function saveLoanSettings(input: {
  loanDays: number;
  maxRenewals: number;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "inventory.manage")) return DENIED;
  const ok = (v: number, [min, max]: readonly [number, number]) =>
    Number.isInteger(v) && v >= min && v <= max;
  if (!ok(input.loanDays, LOAN_LIMITS.loanDays))
    return { error: "จำนวนวันที่ยืมได้ต้องอยู่ระหว่าง 1 ถึง 60" };
  if (!ok(input.maxRenewals, LOAN_LIMITS.maxRenewals))
    return { error: "จำนวนครั้งที่ยืมต่อได้ต้องอยู่ระหว่าง 0 ถึง 20" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("lab_settings").upsert(
    {
      key: "loans",
      value: { loan_days: input.loanDays, max_renewals: input.maxRenewals },
      updated_by: member.personId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  if (error) return fail("บันทึกไม่สำเร็จ", error);
  refresh();
  return {};
}
