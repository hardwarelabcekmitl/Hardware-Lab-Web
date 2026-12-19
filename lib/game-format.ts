// คลังบอร์ดเกมของแล็บ (ตาราง board_games ใน 0025): ชนิดข้อมูล ป้าย ตัวตรวจ และตัวกรอง ใช้ได้ทั้งสองฝั่ง
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/public-games.ts (หน้าสาธารณะ) และ lib/games.ts (หน้าจัดการ)
export type GameLevel = "easy" | "medium" | "hard";
export type Game = {
  id: number;
  name: string;
  playersMin: number;
  playersMax: number;
  minutes: number; // เวลาเล่นต่อรอบโดยประมาณ
  tags: string[]; // แนวเกม
  level: GameLevel;
  language: string;
  copies: number;
  summary: string;
  rulesUrl?: string;
  photo?: string;
  isPublic: boolean;
};
export type GameInput = Omit<Game, "id">;

export const GAME_LEVEL: Record<GameLevel, string> = {
  easy: "เรียนรู้ง่าย",
  medium: "ปานกลาง",
  hard: "ซับซ้อน",
};
export const GAME_LIMIT = {
  name: 100,
  tags: 6,
  tag: 24,
  language: 40,
  summary: 600,
  url: 300,
} as const;
export const GAME_COLUMNS =
  "id, name, players_min, players_max, minutes, tags, level, language, copies, summary, rules_url, photo, is_public";

// "2 ถึง 5 คน" หรือ "2 คน"
export const playersLabel = (g: Pick<Game, "playersMin" | "playersMax">) =>
  g.playersMin === g.playersMax
    ? `${g.playersMin} คน`
    : `${g.playersMin} ถึง ${g.playersMax} คน`;
// "45 นาที" หรือ "1 ชม. 30 นาที"
export const minutesLabel = (m: number) =>
  m < 60
    ? `${m} นาที`
    : m % 60
      ? `${Math.floor(m / 60)} ชม. ${m % 60} นาที`
      : `${m / 60} ชม.`;

const int = (v: unknown, min: number, max: number, d: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : d;
};
const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const isLevel = (v: unknown): v is GameLevel =>
  v === "easy" || v === "medium" || v === "hard";
export const cleanTags = (v: unknown): string[] =>
  [
    ...new Set(
      (Array.isArray(v) ? v : [])
        .map((t) => text(t, GAME_LIMIT.tag))
        .filter(Boolean),
    ),
  ].slice(0, GAME_LIMIT.tags);
// "ปาร์ตี้, วางแผน" -> ["ปาร์ตี้", "วางแผน"]
export const tagsFromText = (s: string) => cleanTags(s.split(/[,\n]/));

// แถวจากฐานข้อมูลเป็น Game ค่าที่จะแสดงเป็นลิงก์หรือรูปตรวจซ้ำตรงนี้ ไม่เชื่อว่าผ่านฟอร์มมาแล้ว
export function toGame(
  r: Record<string, unknown>,
  allowImage: (src: string) => boolean,
): Game {
  const min = int(r.players_min, 1, 99, 1);
  const photo = typeof r.photo === "string" ? r.photo : "";
  const url = typeof r.rules_url === "string" ? r.rules_url : "";
  return {
    id: Number(r.id),
    name: text(r.name, GAME_LIMIT.name),
    playersMin: min,
    playersMax: Math.max(min, int(r.players_max, 1, 99, min)),
    minutes: int(r.minutes, 5, 600, 30),
    tags: cleanTags(r.tags),
    level: isLevel(r.level) ? r.level : "easy",
    language: text(r.language, GAME_LIMIT.language),
    copies: int(r.copies, 1, 99, 1),
    summary: text(r.summary, GAME_LIMIT.summary),
    rulesUrl: /^https:\/\/\S+$/.test(url) ? url : undefined,
    photo: photo && allowImage(photo) ? photo : undefined,
    isPublic: r.is_public !== false,
  };
}

// ตรวจค่าจากฟอร์มก่อนบันทึก คืนแถวที่พร้อมเขียนลงตาราง หรือข้อความบอกว่าต้องแก้อะไร
export function gameRow(
  input: GameInput,
  allowImage: (src: string) => boolean,
): { row: Record<string, unknown> } | { error: string } {
  const name = text(input.name, GAME_LIMIT.name);
  if (!name) return { error: "ใส่ชื่อเกม" };
  const min = Math.round(Number(input.playersMin));
  const max = Math.round(Number(input.playersMax));
  if (!(min >= 1 && min <= 99) || !(max >= 1 && max <= 99))
    return { error: "จำนวนผู้เล่นต้องอยู่ระหว่าง 1 ถึง 99" };
  if (max < min) return { error: "จำนวนผู้เล่นมากสุดต้องไม่น้อยกว่าจำนวนน้อยสุด" };
  const minutes = Math.round(Number(input.minutes));
  if (!(minutes >= 5 && minutes <= 600))
    return { error: "เวลาเล่นต้องอยู่ระหว่าง 5 ถึง 600 นาที" };
  const copies = Math.round(Number(input.copies));
  if (!(copies >= 1 && copies <= 99))
    return { error: "จำนวนชุดต้องอยู่ระหว่าง 1 ถึง 99" };
  if (!isLevel(input.level)) return { error: "เลือกระดับความยาก" };
  const url = text(input.rulesUrl, GAME_LIMIT.url);
  if (url && !/^https:\/\/\S+$/.test(url))
    return { error: "ลิงก์วิธีเล่นต้องขึ้นต้นด้วย https://" };
  const photo = text(input.photo, 500);
  if (photo && !allowImage(photo))
    return { error: "รูปไม่ได้อัปโหลดผ่านเว็บนี้ อัปโหลดใหม่อีกครั้ง" };
  return {
    row: {
      name,
      players_min: min,
      players_max: max,
      minutes,
      tags: cleanTags(input.tags),
      level: input.level,
      language: text(input.language, GAME_LIMIT.language),
      copies,
      summary: text(input.summary, GAME_LIMIT.summary),
      rules_url: url || null,
      photo: photo || null,
      is_public: input.isPublic !== false,
    },
  };
}

// ── ตัวกรองของหน้าสาธารณะ ──
// players: 0 = ไม่กรอง, 1 ถึง 6 = จำนวนคนพอดี, 7 = เจ็ดคนขึ้นไป
// time: "" = ไม่กรอง, "30" และ "60" = ไม่เกินจำนวนนาทีนั้น, "long" = นานกว่าหนึ่งชั่วโมง
export type GameFilter = {
  players: number;
  time: "" | "30" | "60" | "long";
  tag: string;
  q: string;
};
export const NO_FILTER: GameFilter = { players: 0, time: "", tag: "", q: "" };
export function matchGame(g: Game, f: GameFilter) {
  if (f.players === 7 && g.playersMax < 7) return false;
  if (f.players > 0 && f.players < 7)
    if (g.playersMin > f.players || g.playersMax < f.players) return false;
  if (f.time === "30" && g.minutes > 30) return false;
  if (f.time === "60" && g.minutes > 60) return false;
  if (f.time === "long" && g.minutes <= 60) return false;
  if (f.tag && !g.tags.includes(f.tag)) return false;
  const q = f.q.trim().toLowerCase();
  return (
    !q ||
    [g.name, g.summary, ...g.tags].some((x) => x.toLowerCase().includes(q))
  );
}
// แนวเกมทั้งหมดที่มี เรียงตามจำนวนเกมมากไปน้อย
export function allTags(games: Game[]): string[] {
  const n = new Map<string, number>();
  for (const g of games) for (const t of g.tags) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th"))
    .map(([t]) => t);
}
