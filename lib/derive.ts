import { MEMBERS, ME_ID, SKILLS, TRACK_GROUPS, TRACK_UNSURE, type Level, type Member, type Skill } from "./data";

export const BASICS = SKILLS.filter((s) => s.group === "basic");
export const SPECIALS = SKILLS.filter((s) => s.group === "special");
export const ALL_TRACKS = TRACK_GROUPS.flatMap((g) => g.tracks.map((t) => ({ ...t, group: g.name })));

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
export const memberById = (id: string) => MEMBERS.find((m) => m.id === id);
export const trackById = (id: string | null) => ALL_TRACKS.find((t) => t.id === id);
export const trackName = (id: string | null) => trackById(id)?.name ?? TRACK_UNSURE;
export const me = () => memberById(ME_ID) as Member;

export const level = (m: Member, id: string): Level => m.skills[id] ?? 0;
export const teaches = (m: Member) => SKILLS.filter((s) => level(m, s.id) === 3);
export const wants = (m: Member) => m.want.map(skillById).filter((s): s is Skill => Boolean(s));
export const basicsDone = (m: Member) => BASICS.filter((s) => level(m, s.id) >= 2).length;
export const byNick = (a: Member, b: Member) => a.nick.localeCompare(b.nick, "th");

// ชื่อเล่นไทยอาจขึ้นต้นด้วยสระหน้า รูปย่อใช้พยัญชนะตัวแรก
export const initial = (nick: string) => Array.from(nick.replace(/^[เแโใไ]/, ""))[0] ?? "?";

export type GapRow = { skill: Skill; want: number; teach: number };
// คนอยากเรียนเทียบกับคนสอนได้ ต่อทักษะ เรียงจากเรื่องที่ขาดคนสอนมากสุด
export const gapRows = (): GapRow[] =>
  SKILLS.map((skill) => ({
    skill,
    want: MEMBERS.filter((m) => m.want.includes(skill.id)).length,
    teach: MEMBERS.filter((m) => level(m, skill.id) === 3).length,
  }))
    .filter((r) => r.want > 0)
    .sort((a, b) => b.want - b.teach - (a.want - a.teach) || b.want - a.want);
