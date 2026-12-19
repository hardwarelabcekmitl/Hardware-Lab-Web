// ผังห้อง 503: ชนิดของของในผัง ขนาดตั้งต้น และตัวตรวจข้อมูล ใช้ได้ทั้งสองฝั่ง ตัวอ่านฐานข้อมูลอยู่ที่ lib/room.ts
// โครงข้อมูลมาจากเครื่องมือผังห้องของ Pentor (ไฟล์ ผังห้อง-503.html) จึงนำเข้าไฟล์ JSON ที่ส่งออกจากเครื่องมือนั้นได้ตรง ๆ
// หน่วยเป็นเซนติเมตร x = ตามความยาวห้อง y = ตามความกว้างห้อง จุด (0, 0) คือมุมบนซ้ายของผัง
import { LOCATION_RE, type InvLocation } from "@/lib/inventory-format";

export const ROOM = { w: 1050, h: 600 } as const;

export type RoomKind =
  | "zone"
  | "pile"
  | "notlab"
  | "tall"
  | "low"
  | "glass"
  | "parts"
  | "counter"
  | "table"
  | "bigtable"
  | "bench"
  | "board"
  | "printer"
  | "door"
  | "window"
  | "peg"
  | "outlet";

// base = ความสูงจากพื้นถึงก้นของ, tall = ความสูงของตัวของ (ซม. โดยประมาณ ใช้วาด 3 มิติ)
// storage = ที่เก็บของ ผูกรหัสตำแหน่งได้ group ใช้จัดกลุ่มในเมนูเพิ่มของ
export const ROOM_TYPES: Record<
  RoomKind,
  {
    label: string;
    w: number;
    h: number;
    base: number;
    tall: number;
    group: "furn" | "equip" | "plan" | "room";
    storage?: boolean;
  }
> = {
  tall: {
    label: "ตู้เหล็กสูง",
    w: 90,
    h: 45,
    base: 0,
    tall: 180,
    group: "furn",
    storage: true,
  },
  low: {
    label: "ตู้เตี้ยหรือชั้นเครื่องมือ",
    w: 120,
    h: 45,
    base: 0,
    tall: 90,
    group: "furn",
    storage: true,
  },
  glass: {
    label: "ตู้กระจกเตี้ย",
    w: 90,
    h: 45,
    base: 0,
    tall: 90,
    group: "furn",
    storage: true,
  },
  parts: {
    label: "ตู้ลิ้นชักชิ้นส่วน",
    w: 90,
    h: 45,
    base: 0,
    tall: 100,
    group: "furn",
    storage: true,
  },
  counter: {
    label: "เคาน์เตอร์หรือโต๊ะติดผนัง",
    w: 200,
    h: 60,
    base: 0,
    tall: 75,
    group: "furn",
    storage: true,
  },
  table: { label: "โต๊ะทำงาน", w: 150, h: 75, base: 0, tall: 75, group: "furn" },
  bigtable: {
    label: "โต๊ะใหญ่",
    w: 180,
    h: 90,
    base: 0,
    tall: 75,
    group: "furn",
  },
  bench: {
    label: "โต๊ะช่างหรือโต๊ะบัดกรี",
    w: 120,
    h: 60,
    base: 0,
    tall: 90,
    group: "furn",
    storage: true,
  },
  board: {
    label: "ไวท์บอร์ดล้อเลื่อน",
    w: 180,
    h: 60,
    base: 60,
    tall: 120,
    group: "furn",
  },
  printer: {
    label: "เครื่องพิมพ์ 3 มิติ",
    w: 55,
    h: 55,
    base: 75,
    tall: 45,
    group: "equip",
  },
  zone: {
    label: "โซน (พื้นที่ใช้งาน)",
    w: 300,
    h: 200,
    base: 0,
    tall: 1,
    group: "plan",
  },
  pile: {
    label: "กองของรอคัดแยก",
    w: 150,
    h: 100,
    base: 0,
    tall: 70,
    group: "plan",
  },
  notlab: {
    label: "ของที่ไม่ใช่ของแล็บ",
    w: 60,
    h: 60,
    base: 0,
    tall: 110,
    group: "plan",
  },
  door: { label: "ประตู", w: 90, h: 10, base: 0, tall: 210, group: "room" },
  window: {
    label: "หน้าต่าง",
    w: 200,
    h: 10,
    base: 90,
    tall: 120,
    group: "room",
  },
  peg: {
    label: "บอร์ดติดผนัง",
    w: 200,
    h: 8,
    base: 100,
    tall: 100,
    group: "room",
  },
  outlet: { label: "ปลั๊กไฟ", w: 15, h: 15, base: 30, tall: 10, group: "room" },
};
export const ROOM_GROUPS: [string, string][] = [
  ["furn", "เฟอร์นิเจอร์"],
  ["equip", "อุปกรณ์"],
  ["plan", "วางแผน"],
  ["room", "โครงห้อง"],
];

export type RoomItem = {
  id: number;
  type: RoomKind;
  name: string;
  code: string; // รหัสตำแหน่งใน inv_locations ว่าง = ยังไม่ผูก
  x: number;
  y: number;
  w: number;
  h: number;
  note: string;
};
export type RoomTab = "current" | "plan";
export type RoomDoc = Record<RoomTab, RoomItem[]>;
export const EMPTY_ROOM: RoomDoc = { current: [], plan: [] };
export const MAX_ROOM_ITEMS = 300;

const num = (v: unknown, min: number, max: number, d: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, Math.round(v)))
    : d;
const text = (v: unknown, n: number) =>
  typeof v === "string" ? v.trim().slice(0, n) : "";

function cleanItems(raw: unknown): RoomItem[] {
  if (!Array.isArray(raw)) return [];
  const out: RoomItem[] = [];
  const seen = new Set<number>();
  for (const r of raw.slice(0, MAX_ROOM_ITEMS)) {
    if (!r || typeof r !== "object") continue;
    const v = r as Record<string, unknown>;
    if (typeof v.type !== "string" || !(v.type in ROOM_TYPES)) continue;
    const type = v.type as RoomKind;
    let id = num(v.id, 1, 1e9, 0);
    while (!id || seen.has(id)) id = (out.length ? Math.max(...seen) : 0) + 1;
    seen.add(id);
    const w = num(v.w, 5, ROOM.w, ROOM_TYPES[type].w);
    const h = num(v.h, 5, ROOM.h, ROOM_TYPES[type].h);
    const code = text(v.code, 24);
    out.push({
      id,
      type,
      name: text(v.name, 60) || ROOM_TYPES[type].label,
      code: LOCATION_RE.test(code) ? code : "",
      x: num(v.x, 0, ROOM.w - w, 0),
      y: num(v.y, 0, ROOM.h - h, 0),
      w,
      h,
      note: text(v.note, 200),
    });
  }
  return out;
}

// รับได้ทั้งเอกสารที่เว็บบันทึก ({ current, plan }) และไฟล์จากเครื่องมือผังห้องเดิม ({ layouts: { current, plan } })
// ค่าที่รูปแบบไม่ถูกถูกตัดทิ้ง ไม่ error ใช้ทั้งตอนอ่านจากฐานข้อมูลและตอนนำเข้าไฟล์
export function cleanRoom(raw: unknown): RoomDoc {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const src = (
    v.layouts && typeof v.layouts === "object" ? v.layouts : v
  ) as Record<string, unknown>;
  return { current: cleanItems(src.current), plan: cleanItems(src.plan) };
}

export const nextRoomId = (items: RoomItem[]) =>
  items.reduce((m, i) => Math.max(m, i.id), 0) + 1;

// รหัสตำแหน่งทั้งหมดที่อยู่ในของชิ้นนี้: ตัวมันเอง และตำแหน่งที่อยู่ข้างใน (ไล่ตามช่อง parent)
export function codesInside(code: string, locations: InvLocation[]): string[] {
  if (!code) return [];
  const out = [code];
  for (let i = 0; i < out.length; i++)
    for (const l of locations)
      if (l.parent === out[i] && !out.includes(l.code)) out.push(l.code);
  return out;
}
// ของชิ้นไหนในผังเป็นที่อยู่ของรหัสตำแหน่งนี้ (ตรงตัว หรืออยู่ข้างใน)
export function holderOf(
  loc: string | null,
  items: RoomItem[],
  locations: InvLocation[],
): RoomItem | undefined {
  let at: string | null | undefined = loc;
  for (let hop = 0; at && hop < 8; hop++) {
    const hit = items.find((i) => i.code === at);
    if (hit) return hit;
    at = locations.find((l) => l.code === at)?.parent;
  }
  return undefined;
}

// ของที่กินพื้นที่บนพื้นจริง ใช้ตรวจว่าวางซ้อนกันหรือไม่ (โซน กองของ และโครงห้องซ้อนกับของอื่นได้)
const SOLID: RoomKind[] = [
  "tall",
  "low",
  "glass",
  "parts",
  "counter",
  "table",
  "bigtable",
  "bench",
  "board",
];
export const snap = (v: number, step = 5) => Math.round(v / step) * step;
// จัดให้อยู่ในห้องและลงตาราง 5 ซม.
export function fitItem(it: RoomItem): RoomItem {
  const w = Math.min(ROOM.w, Math.max(10, snap(it.w)));
  const h = Math.min(ROOM.h, Math.max(10, snap(it.h)));
  return {
    ...it,
    w,
    h,
    x: Math.min(ROOM.w - w, Math.max(0, snap(it.x))),
    y: Math.min(ROOM.h - h, Math.max(0, snap(it.y))),
  };
}
// หมุน 90 องศารอบจุดกึ่งกลางของตัวเอง
export const rotateItem = (it: RoomItem): RoomItem =>
  fitItem({
    ...it,
    w: it.h,
    h: it.w,
    x: it.x + it.w / 2 - it.h / 2,
    y: it.y + it.h / 2 - it.w / 2,
  });
// รหัสของของที่วางซ้อนกับของชิ้นอื่น
export function overlapping(items: RoomItem[]): number[] {
  const solid = items.filter((i) => SOLID.includes(i.type));
  const out = new Set<number>();
  for (let a = 0; a < solid.length; a++)
    for (let b = a + 1; b < solid.length; b++) {
      const p = solid[a];
      const q = solid[b];
      if (
        p.x < q.x + q.w &&
        q.x < p.x + p.w &&
        p.y < q.y + q.h &&
        q.y < p.y + p.h
      ) {
        out.add(p.id);
        out.add(q.id);
      }
    }
  return [...out];
}
