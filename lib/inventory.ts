import { sampleInventory, sampleLoans } from "@/lib/dev-sample";
import type { InboxItem } from "@/lib/inbox";
import {
  DEFAULT_LOAN_SETTINGS,
  LOAN_LIMITS,
  isOverdue,
  type Holder,
  type InvItem,
  type InvLocation,
  type Loan,
  type LoanSettings,
} from "@/lib/inventory-format";
import { isAllowedImage } from "@/lib/media";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { dateParts } from "@/lib/thai-date";

// อ่านทะเบียนอุปกรณ์และการยืมคืน ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// กฎของตาราง (0027) กรองให้: ทุกคนเห็นทะเบียน ส่วนรายการยืมเห็นของตัวเอง คนที่มีสิทธิ์เข้าห้อง 503 และกรรมการเห็นทั้งหมด
export type Inventory = {
  items: InvItem[];
  locations: InvLocation[];
  holders: Holder[];
  settings: LoanSettings;
  now: number;
  error?: string; // มีค่าเมื่อยังไม่ได้รัน 0027
};

const within = (
  v: unknown,
  [min, max]: readonly [number, number],
  d: number,
) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : d;

export async function getInventory(): Promise<Inventory> {
  const now = Date.now();
  if (await sampleOn()) return { ...(await sampleInventory(now)), now };
  const empty: Inventory = {
    items: [],
    locations: [],
    holders: [],
    settings: DEFAULT_LOAN_SETTINGS,
    now,
  };
  if (!hasSupabase) return empty;
  const supabase = await createSupabaseServer();
  const [items, locations, holders, settings] = await Promise.all([
    supabase.from("inv_items").select("*").order("name"),
    supabase.from("inv_locations").select("*").order("code"),
    supabase.rpc("inv_holders"),
    supabase.from("lab_settings").select("value").eq("key", "loans"),
  ]);
  const error = items.error ?? locations.error;
  if (error) {
    console.warn("[inventory] อ่านไม่ได้ (รัน 0027 แล้วหรือยัง):", error.message);
    return { ...empty, error: error.message };
  }
  const value = (settings.data?.[0]?.value ?? {}) as Record<string, unknown>;
  return {
    items: (items.data ?? []).map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      category: r.category,
      kind: r.kind === "consumable" ? "consumable" : "tool",
      qty: r.qty,
      unit: r.unit,
      location: r.location,
      status: r.status === "repair" || r.status === "retired" ? r.status : "ok",
      outsidersOk: r.outsiders_ok !== false,
      inRoomOnly: r.in_room_only === true,
      note: r.note,
    })),
    locations: (locations.data ?? []).map((r) => ({
      code: r.code,
      name: r.name,
      parent: r.parent,
      note: r.note,
    })),
    holders: ((holders.data ?? []) as Record<string, unknown>[]).map((r) => ({
      itemId: r.item_id as number,
      qty: r.qty as number,
      borrower: pid(r.borrower_id),
      external: r.external === true,
      dueAt: (r.due_at as string | null) ?? null,
    })),
    settings: {
      loanDays: within(
        value.loan_days,
        LOAN_LIMITS.loanDays,
        DEFAULT_LOAN_SETTINGS.loanDays,
      ),
      maxRenewals: within(
        value.max_renewals,
        LOAN_LIMITS.maxRenewals,
        DEFAULT_LOAN_SETTINGS.maxRenewals,
      ),
    },
    now,
  };
}

// สมาชิกอ้างด้วยเลข people.id ฐานข้อมูลคืนเป็นตัวเลข โค้ดทั้งเว็บถือเป็นข้อความ (เหมือน Member.id)
const pid = (v: unknown) => (v == null ? null : String(v));

// รูปแสดงเฉพาะที่อยู่ในที่เก็บของแล็บ
const photos = (v: unknown) =>
  (Array.isArray(v) ? v : []).filter(
    (p): p is string => typeof p === "string" && isAllowedImage(p),
  );

// รายการยืมที่คนที่ล็อกอินอยู่มีสิทธิ์เห็น ใหม่สุดขึ้นก่อน
export async function getLoans(): Promise<Loan[]> {
  if (await sampleOn()) return sampleLoans(Date.now());
  if (!hasSupabase) return [];
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("inv_loans")
    .select("*")
    .order("requested_at", { ascending: false })
    .limit(400);
  if (error) return [];
  return (data ?? []).map((r) => ({
    id: r.id,
    itemId: r.item_id,
    kind: r.kind === "issue" ? "issue" : "borrow",
    qty: r.qty,
    borrower: pid(r.borrower_id),
    ext: r.ext_name
      ? {
          name: r.ext_name,
          studentId: r.ext_student_id ?? "",
          contact: r.ext_contact ?? "",
          cardHeld: r.ext_card_held === true,
        }
      : null,
    projectId: r.project_id,
    purpose: r.purpose,
    status: r.status,
    requestedAt: r.requested_at,
    approvedBy: pid(r.approved_by),
    decisionNote: r.decision_note,
    outPhotos: photos(r.out_photos),
    dueAt: r.due_at,
    renewals: r.renewals,
    returnedAt: r.returned_at,
    receivedBy: pid(r.received_by),
    returnQty: r.return_qty,
    returnState: r.return_state,
    returnNote: r.return_note,
    returnPhotos: photos(r.return_photos),
  }));
}

// รายการเรื่องยืมคืนสำหรับ "ของฉันตอนนี้" บนหน้าแรกและกระดิ่ง (lib/inbox.ts)
// ผู้ยืม: ของที่เกินกำหนดหรือใกล้ครบกำหนด และคำขอที่ถูกปฏิเสธ
// คนที่มีสิทธิ์เข้าห้อง 503: คำขอของคนอื่นที่รออนุมัติ
// กรรมการ: ของที่เกินกำหนด ของที่คืนไม่ครบหรือชำรุด และสมาชิกที่ออกจากแล็บแล้วแต่ยังถือของ
const RECENT_MS = 14 * 864e5;
export async function getLoanInbox(opts: {
  meId: string | null;
  roomAccess: boolean;
  committee: boolean;
  memberIds: string[]; // slug ของสมาชิกปัจจุบัน
}): Promise<InboxItem[]> {
  const [loans, inv] = await Promise.all([getLoans(), getInventory()]);
  if (!loans.length) return [];
  const meId = opts.meId;
  const now = inv.now;
  const nameOf = (id: number) =>
    inv.items.find((i) => i.id === id)?.name ?? "อุปกรณ์";
  const short = (t: string | null) => (t ? dateParts(t).short : "");
  const out: InboxItem[] = [];

  for (const l of loans) {
    if (l.borrower !== meId || !meId) continue;
    if (l.status === "out" && l.dueAt) {
      const left = new Date(l.dueAt).getTime() - now;
      if (left < 0)
        out.push({
          key: `loan-late${l.id}`,
          icon: "clock",
          text: `เกินกำหนดคืน: ${nameOf(l.itemId)}`,
          sub: `กำหนดคืน ${short(l.dueAt)} นำมาคืนที่ห้อง 503`,
          href: "/inventory",
          tone: "warn",
        });
      else if (left < 864e5)
        out.push({
          key: `loan-due${l.id}:${l.renewals}`,
          icon: "clock",
          text: `ใกล้ครบกำหนดคืน: ${nameOf(l.itemId)}`,
          sub: `กำหนดคืน ${short(l.dueAt)} ยืมต่อได้ที่หน้าอุปกรณ์`,
          href: "/inventory",
        });
    }
    if (
      l.status === "rejected" &&
      new Date(l.requestedAt).getTime() > now - RECENT_MS
    )
      out.push({
        key: `loan-no${l.id}`,
        icon: "x",
        text: `ไม่อนุมัติคำขอ${l.kind === "issue" ? "เบิก" : "ยืม"}: ${nameOf(l.itemId)}`,
        sub: l.decisionNote || undefined,
        href: "/inventory",
        tone: "warn",
      });
  }

  if (opts.roomAccess) {
    const waiting = loans.filter(
      (l) => l.status === "requested" && l.borrower !== meId,
    ).length;
    if (waiting)
      out.push({
        key: `loan-wait:${waiting}`,
        icon: "check",
        text: `มีคำขอยืมอุปกรณ์ ${waiting} รายการรออนุมัติ`,
        sub: "อนุมัติเมื่อส่งมอบอุปกรณ์ที่ห้อง 503",
        href: "/inventory/desk",
      });
  }

  if (opts.committee) {
    const late = loans.filter(
      (l) => isOverdue(l, now) && l.borrower !== meId,
    ).length;
    if (late)
      out.push({
        key: `loan-over:${late}`,
        icon: "clock",
        text: `มีอุปกรณ์เกินกำหนดคืน ${late} รายการ`,
        href: "/inventory/desk",
        tone: "warn",
      });
    for (const l of loans) {
      if (
        l.status !== "returned" ||
        !l.returnedAt ||
        new Date(l.returnedAt).getTime() < now - RECENT_MS
      )
        continue;
      if (l.returnState === "ok" && (l.returnQty ?? l.qty) >= l.qty) continue;
      out.push({
        key: `loan-bad${l.id}`,
        icon: "x",
        text: `คืนไม่ครบหรือชำรุด: ${nameOf(l.itemId)}`,
        sub: l.returnNote || undefined,
        href: "/inventory/desk",
        tone: "warn",
      });
    }
    const current = new Set(opts.memberIds);
    const gone = loans.filter(
      (l) => l.status === "out" && l.borrower && !current.has(l.borrower),
    ).length;
    if (gone)
      out.push({
        key: `loan-gone:${gone}`,
        icon: "users",
        text: `สมาชิกที่ออกจากแล็บแล้วยังมีอุปกรณ์ค้างคืน ${gone} รายการ`,
        href: "/inventory/desk",
        tone: "warn",
      });
  }
  return out;
}
