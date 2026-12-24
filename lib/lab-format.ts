// ผังห้องปฏิบัติการ 3 มิติ: ขนาดห้อง ชนิดของ และตัวตรวจข้อมูล ใช้ได้ทั้งสองฝั่ง ตัวอ่านฐานข้อมูลอยู่ที่ lib/lab.ts
// หน่วยเป็นเมตร จุด (0, 0) คือมุมซ้ายบนฝั่งหน้าต่าง x ไปขวา z ไปทางประตู มุม 0 = หันหาประตู
// วัดจากรูปถ่าย โดยถือว่ากระเบื้องพื้น 1 แผ่น = 30.48 ซม.
export const TILE = 0.3048;
export const LAB = { w: 65.8 * TILE, d: 35.1 * TILE, h: 2.75 } as const;

// n = ชื่อ c = กลุ่ม w, d, h = กว้าง ลึก สูง k = สีของของจริง (เป็นสีวัสดุในฉาก 3 มิติ ไม่ใช่สีของหน้าเว็บ)
export const LAB_TYPES = {
  desk: { n: "โต๊ะทำงาน", c: "desk", w: 1.2, d: 0.7, h: 0.75, k: "#a9743f" },
  deskred: {
    n: "โต๊ะคลุมผ้าแดง",
    c: "desk",
    w: 1.2,
    d: 0.6,
    h: 0.75,
    k: "#b3142b",
  },
  deskwhite: { n: "โต๊ะขาว", c: "desk", w: 1.2, d: 0.6, h: 0.75, k: "#eceff2" },
  fold: { n: "โต๊ะพับยาว", c: "desk", w: 1.8, d: 0.6, h: 0.74, k: "#8f6a45" },
  game: { n: "โต๊ะบอร์ดเกม", c: "desk", w: 2.47, d: 1.22, h: 0.78, k: "#4a2c1d" },
  maroon: {
    n: "โต๊ะผ้าเลือดหมู",
    c: "desk",
    w: 1.75,
    d: 0.93,
    h: 0.75,
    k: "#6d1f36",
  },
  bluet: {
    n: "โต๊ะผ้าน้ำเงิน",
    c: "desk",
    w: 0.95,
    d: 0.95,
    h: 0.75,
    k: "#1c36a8",
  },
  blackt: { n: "โต๊ะผ้าดำ", c: "desk", w: 0.7, d: 0.65, h: 0.75, k: "#1b1c22" },
  steel: {
    n: "เก้าอี้น้ำเงินเข้ม",
    c: "chair",
    w: 0.45,
    d: 0.5,
    h: 0.9,
    k: "#1f2a4a",
  },
  tall: { n: "ตู้เหล็กสูง", c: "big", w: 1.2, d: 0.45, h: 1.85, k: "#8d8a80" },
  low: { n: "ตู้เตี้ยบานทึบ", c: "big", w: 1.23, d: 0.45, h: 0.9, k: "#c9c5ae" },
  glass: {
    n: "ตู้เตี้ยบานกระจก",
    c: "big",
    w: 1.23,
    d: 0.45,
    h: 0.9,
    k: "#c9c5ae",
  },
  file: { n: "ตู้ลิ้นชักเอกสาร", c: "big", w: 0.46, d: 0.62, h: 1.32, k: "#6d7076" },
  shelf: { n: "ชั้นวางของ", c: "big", w: 0.6, d: 0.35, h: 1.5, k: "#dfe2e2" },
  rail: { n: "ราวแขวนเสื้อ", c: "big", w: 1.1, d: 0.4, h: 1.6, k: "#5b5f68" },
  fridge: { n: "ตู้เย็น", c: "big", w: 0.6, d: 0.65, h: 1.65, k: "#a9adb2" },
  cooler: { n: "ตู้แช่น้ำ", c: "big", w: 0.64, d: 0.6, h: 1.9, k: "#1b3fae" },
  ice: { n: "ตู้ไอศกรีม", c: "big", w: 0.95, d: 0.6, h: 0.88, k: "#c9202c" },
  snack: { n: "ชั้นขายขนม", c: "big", w: 0.62, d: 0.5, h: 1.5, k: "#2b50b8" },
  air: {
    n: "เครื่องฟอกอากาศตั้งพื้น",
    c: "big",
    w: 0.58,
    d: 0.5,
    h: 1.85,
    k: "#f1f2ee",
  },
  copier: {
    n: "เครื่องถ่ายเอกสาร",
    c: "big",
    w: 0.6,
    d: 0.65,
    h: 1.1,
    k: "#e9e7dc",
  },
  post: { n: "จุดล้างมือ", c: "big", w: 0.3, d: 0.3, h: 1.05, k: "#e6dcc3" },
  boxes: { n: "กองกล่อง", c: "big", w: 0.6, d: 0.5, h: 0.85, k: "#b98a55" },
} as const;
export type LabKind = keyof typeof LAB_TYPES;
export const LAB_GROUPS = [
  ["desk", "โต๊ะ"],
  ["chair", "เก้าอี้"],
  ["big", "ตู้และของชิ้นใหญ่"],
] as const;

export type LabItem = {
  t: LabKind;
  x: number;
  z: number;
  r: number; // องศา
  w: number;
  d: number;
};
export type LabItems = Record<string, LabItem>;
export type LabPatch = Record<string, LabItem | null>; // null = ลบชิ้นนั้น
export type LabLayout = {
  id: string;
  name: string;
  items: LabItems;
  current: boolean;
};
export const MAX_LAB_ITEMS = 1000;
export const MAX_LAB_NAME = 40;

const ID_RE = /^[a-z0-9]{1,32}$/i;
const num = (v: unknown, min: number, max: number, d: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000
    : d;

function cleanItem(raw: unknown): LabItem | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.t !== "string" || !Object.hasOwn(LAB_TYPES, v.t)) return null;
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z)) return null;
  const t = v.t as LabKind;
  return {
    t,
    x: num(v.x, 0, LAB.w, 0),
    z: num(v.z, 0, LAB.d, 0),
    r: num(v.r, -360, 360, 0),
    w: num(v.w, 0.2, 4, LAB_TYPES[t].w),
    d: num(v.d, 0.2, 4, LAB_TYPES[t].d),
  };
}

// ค่าที่รูปแบบไม่ถูกถูกตัดทิ้ง ใช้ทั้งตอนอ่านจากฐานข้อมูลและก่อนบันทึก
export function cleanLab(raw: unknown): LabItems {
  const out: LabItems = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, v] of Object.entries(raw).slice(0, MAX_LAB_ITEMS)) {
    const item = ID_RE.test(id) ? cleanItem(v) : null;
    if (item) out[id] = item;
  }
  return out;
}
// ต่างจาก cleanLab ตรงที่ null มีความหมายว่าลบ ค่าที่เสียถูกข้าม ไม่กลายเป็นการลบ
export function cleanLabPatch(raw: unknown): LabPatch {
  const out: LabPatch = cleanLab(raw);
  if (raw && typeof raw === "object")
    for (const [id, v] of Object.entries(raw).slice(0, MAX_LAB_ITEMS))
      if (v === null && ID_RE.test(id)) out[id] = null;
  return out;
}
export const cleanLabName = (v: unknown) =>
  typeof v === "string" ? v.trim().slice(0, MAX_LAB_NAME) : "";
