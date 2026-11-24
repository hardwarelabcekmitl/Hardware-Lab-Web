import {
  TRACK_GROUPS,
  TRACK_UNSURE,
  type Level,
  type Member,
  type Skill,
} from "./data";

// ทุกฟังก์ชันที่ใช้รายการทักษะ รับ skills จาก catalog เป็นตัวแรก (รายการแก้จากหน้าเว็บได้ จึงไม่มีค่าคงที่ในไฟล์นี้)
export const basicsOf = (skills: Skill[]) =>
  skills.filter((s) => s.group === "basic");
export const specialsOf = (skills: Skill[]) =>
  skills.filter((s) => s.group === "special");
export const ALL_TRACKS = TRACK_GROUPS.flatMap((g) =>
  g.tracks.map((t) => ({ ...t, group: g.name })),
);

export const skillById = (skills: Skill[], id: string) =>
  skills.find((s) => s.id === id);
export const memberById = (members: Member[], id: string) =>
  members.find((m) => m.id === id);
export const trackById = (id: string | null) =>
  ALL_TRACKS.find((t) => t.id === id);
export const trackName = (id: string | null) =>
  trackById(id)?.name ?? TRACK_UNSURE;

export const level = (m: Member, id: string): Level => m.skills[id] ?? 0;
export const teaches = (skills: Skill[], m: Member) =>
  skills.filter((s) => level(m, s.id) === 3);
export const wants = (skills: Skill[], m: Member) =>
  m.want
    .map((id) => skillById(skills, id))
    .filter((s): s is Skill => Boolean(s));
export const basicsDone = (skills: Skill[], m: Member) =>
  basicsOf(skills).filter((s) => level(m, s.id) >= 2).length;
export const byNick = (a: Member, b: Member) =>
  a.nick.localeCompare(b.nick, "th");

// ชื่อเล่นไทยอาจขึ้นต้นด้วยสระหน้า รูปย่อใช้พยัญชนะตัวแรก
export const initial = (nick: string) =>
  Array.from(nick.replace(/^[เแโใไ]/, ""))[0] ?? "?";

export type GapRow = { skill: Skill; want: number; teach: number };
// คนอยากเรียนเทียบกับคนสอนได้ ต่อทักษะ เรียงจากเรื่องที่ขาดคนสอนมากสุด
export const gapRows = (skills: Skill[], members: Member[]): GapRow[] =>
  skills
    .map((skill) => ({
      skill,
      want: members.filter((m) => m.want.includes(skill.id)).length,
      teach: members.filter((m) => level(m, skill.id) === 3).length,
    }))
    .filter((r) => r.want > 0)
    .sort((a, b) => b.want - b.teach - (a.want - a.teach) || b.want - a.want);

// ระดับที่ผ่านการตรวจของกรรมการ (0 = ยังไม่มี) มาจากผลงานที่ผ่านในตาราง skill_evidence
export const verifiedLevel = (m: Member, id: string) => m.verified?.[id] ?? 0;
// ระดับปัจจุบันของทักษะนี้ผ่านการตรวจแล้วหรือยัง ใช้กับระดับทำได้เองและสอนได้เท่านั้น
// undefined = ระดับต่ำกว่าทำได้เอง จึงไม่มีเรื่องรับรอง
export const verifiedState = (m: Member, id: string) =>
  level(m, id) >= 2 ? verifiedLevel(m, id) >= level(m, id) : undefined;
