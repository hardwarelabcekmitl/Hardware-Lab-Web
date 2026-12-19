// ทะเบียนอุปกรณ์ห้อง 503 และการยืมคืน (ตารางใน 0027_inventory_loans.sql) ชนิดข้อมูล ป้าย และตัวช่วย ใช้ได้ทั้งสองฝั่ง
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/inventory.ts
export type ItemKind = "tool" | "consumable";
export type ItemStatus = "ok" | "repair" | "retired";
export type InvItem = {
  id: number;
  code: string | null;
  name: string;
  category: string;
  kind: ItemKind;
  qty: number; // tool = ทั้งหมดที่แล็บมี, consumable = คงเหลือ
  unit: string;
  location: string | null; // รหัสตำแหน่ง
  status: ItemStatus;
  outsidersOk: boolean;
  inRoomOnly: boolean;
  note: string;
};
export type InvLocation = {
  code: string;
  name: string;
  parent: string | null;
  note: string;
};
// ใครถือของอยู่ สมาชิกทุกคนเห็นได้ ผู้ที่ไม่ใช่สมาชิกไม่มีชื่อ
export type Holder = {
  itemId: number;
  qty: number;
  borrower: string | null;
  external: boolean;
  dueAt: string | null;
};
export type LoanStatus =
  "requested" | "out" | "issued" | "returned" | "rejected" | "cancelled";
export type Loan = {
  id: number;
  itemId: number;
  kind: "borrow" | "issue";
  qty: number;
  borrower: string | null; // slug ของสมาชิก ว่าง = ผู้ที่ไม่ใช่สมาชิก
  ext: {
    name: string;
    studentId: string;
    contact: string;
    cardHeld: boolean;
  } | null;
  projectId: number | null;
  purpose: string;
  status: LoanStatus;
  requestedAt: string;
  approvedBy: string | null;
  decisionNote: string;
  outPhotos: string[];
  dueAt: string | null;
  renewals: number;
  returnedAt: string | null;
  receivedBy: string | null;
  returnQty: number | null;
  returnState: "ok" | "damaged" | "lost" | null;
  returnNote: string;
  returnPhotos: string[];
};
export type LoanSettings = { loanDays: number; maxRenewals: number };
export const DEFAULT_LOAN_SETTINGS: LoanSettings = {
  loanDays: 3,
  maxRenewals: 2,
};
export const LOAN_LIMITS = { loanDays: [1, 60], maxRenewals: [0, 20] } as const;
export const MAX_LOAN_PHOTOS = 3;

export const ITEM_KIND: Record<ItemKind, string> = {
  tool: "อุปกรณ์ (ยืมแล้วคืน)",
  consumable: "วัสดุสิ้นเปลือง (เบิก)",
};
export const ITEM_STATUS: Record<ItemStatus, string> = {
  ok: "ใช้ได้",
  repair: "ส่งซ่อม",
  retired: "เลิกใช้",
};
export const LOAN_STATUS: Record<LoanStatus, string> = {
  requested: "รออนุมัติ",
  out: "กำลังยืม",
  issued: "เบิกแล้ว",
  returned: "คืนแล้ว",
  rejected: "ไม่อนุมัติ",
  cancelled: "ยกเลิก",
};
export const RETURN_STATE = {
  ok: "สภาพปกติ",
  damaged: "ชำรุด",
  lost: "ไม่ได้คืน",
} as const;

// คำกริยาของชนิดนั้น: ยืม หรือ เบิก
export const verbOf = (kind: ItemKind | "borrow" | "issue") =>
  kind === "tool" || kind === "borrow" ? "ยืม" : "เบิก";

// จำนวนที่ถูกยืมอยู่ของอุปกรณ์หนึ่งรายการ
export const outQty = (holders: Holder[], itemId: number) =>
  holders.filter((h) => h.itemId === itemId).reduce((n, h) => n + h.qty, 0);
// จำนวนที่ยืมหรือเบิกได้ตอนนี้ กฎเดียวกับฟังก์ชัน inv_available ในฐานข้อมูล
export const availableQty = (item: InvItem, holders: Holder[]) =>
  item.kind === "consumable"
    ? item.qty
    : Math.max(0, item.qty - outQty(holders, item.id));
export const isOverdue = (
  l: { status: string; dueAt: string | null },
  now: number,
) =>
  l.status === "out" && l.dueAt !== null && new Date(l.dueAt).getTime() < now;

export const CODE_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,31}$/;
export const LOCATION_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,23}$/;

// ── นำเข้าทะเบียนจากไฟล์ CSV (ส่งออกจาก Google Sheet ที่ใช้กรอกวันจัดห้อง) ──
// หัวตารางต้องตรงกับรายการนี้ ลำดับสลับได้ คอลัมน์ที่ไม่รู้จักถูกข้าม
export const CSV_HEADERS = [
  "รหัส",
  "ชื่อ",
  "หมวด",
  "ชนิด",
  "จำนวน",
  "หน่วย",
  "ตำแหน่ง",
  "สภาพ",
  "ใช้ในห้องเท่านั้น",
  "ผู้ที่ไม่ใช่สมาชิกยืมได้",
  "หมายเหตุ",
] as const;
export const CSV_TEMPLATE =
  `﻿${CSV_HEADERS.join(",")}\r\n` +
  `MM-01,มัลติมิเตอร์ดิจิทัล,เครื่องมือวัด,อุปกรณ์,4,เครื่อง,A-1,ใช้ได้,ไม่,ใช่,ตัวอย่าง ลบแถวนี้ก่อนนำเข้า\r\n` +
  `,ตัวต้านทาน 10k 1/4W,ชิ้นส่วน,วัสดุสิ้นเปลือง,200,ตัว,B-2,ใช้ได้,ไม่,ใช่,ตัวอย่าง ลบแถวนี้ก่อนนำเข้า\r\n`;

export type ImportRow = Omit<InvItem, "id">;

// อ่าน CSV แบบพื้นฐาน: รองรับช่องที่ครอบด้วยเครื่องหมายคำพูด และเครื่องหมายคำพูดซ้อน
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const yes = (v: string) => /^(ใช่|ได้|y|yes|true|1)$/i.test(v.trim());
// แปลงแถวของ CSV เป็นรายการอุปกรณ์ คืนทั้งแถวที่ใช้ได้และข้อผิดพลาดรายแถว (เลขแถวนับแบบในชีต เริ่มที่ 2)
export function rowsToItems(table: string[][]): {
  items: ImportRow[];
  errors: string[];
} {
  const [head, ...body] = table;
  if (!head) return { items: [], errors: ["ไฟล์ว่าง"] };
  const col = (name: string) => head.findIndex((h) => h.trim() === name);
  const at = Object.fromEntries(CSV_HEADERS.map((h) => [h, col(h)])) as Record<
    (typeof CSV_HEADERS)[number],
    number
  >;
  if (at["ชื่อ"] < 0) return { items: [], errors: ['ไม่พบคอลัมน์ "ชื่อ" ในแถวแรก'] };
  const items: ImportRow[] = [];
  const errors: string[] = [];
  body.forEach((r, i) => {
    const line = i + 2;
    const get = (h: (typeof CSV_HEADERS)[number]) =>
      at[h] >= 0 ? (r[at[h]] ?? "").trim() : "";
    const name = get("ชื่อ");
    if (!name) return errors.push(`แถว ${line}: ไม่มีชื่อ`);
    const code = get("รหัส");
    if (code && !CODE_RE.test(code))
      return errors.push(
        `แถว ${line}: รหัส "${code}" ใช้ได้เฉพาะ A-Z 0-9 . _ / -`,
      );
    const location = get("ตำแหน่ง");
    if (location && !LOCATION_RE.test(location))
      return errors.push(
        `แถว ${line}: ตำแหน่ง "${location}" ใช้ได้เฉพาะ A-Z 0-9 . _ / -`,
      );
    const qtyText = get("จำนวน");
    const qty = qtyText === "" ? 1 : Number(qtyText);
    if (!Number.isInteger(qty) || qty < 0 || qty > 100000)
      return errors.push(`แถว ${line}: จำนวน "${qtyText}" ต้องเป็นเลขจำนวนเต็ม`);
    const kindText = get("ชนิด");
    const statusText = get("สภาพ");
    items.push({
      code: code || null,
      name: name.slice(0, 120),
      category: get("หมวด").slice(0, 40),
      kind: /สิ้นเปลือง|เบิก|consumable/i.test(kindText) ? "consumable" : "tool",
      qty,
      unit: (get("หน่วย") || "ชิ้น").slice(0, 12),
      location: location || null,
      status: /ซ่อม|เสีย|repair/i.test(statusText) ? "repair" : "ok",
      inRoomOnly: yes(get("ใช้ในห้องเท่านั้น")),
      // ไม่ได้กรอก = ยืมได้
      outsidersOk:
        get("ผู้ที่ไม่ใช่สมาชิกยืมได้") === "" ? true : yes(get("ผู้ที่ไม่ใช่สมาชิกยืมได้")),
      note: get("หมายเหตุ").slice(0, 300),
    });
  });
  return { items, errors };
}
