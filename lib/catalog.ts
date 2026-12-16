import {
  DEFAULT_SKILLS,
  DEFAULT_YEAR_GUIDE,
  type Skill,
  type YearGuide,
} from "@/lib/data";
import {
  DEFAULT_SKILL_MAPS,
  ROOT_ID,
  stagesOf,
  type MapNode,
  type SkillMap,
} from "@/lib/roadmaps";

// catalog = รายการที่ทั้งเว็บใช้ร่วมกัน: ทักษะ แนวทางรายปี และแผนที่ของแต่ละสาย
// ค่าตั้งต้นอยู่ในโค้ด กรรมการแก้ทับได้จากหน้า /manage/catalog (ตาราง lab_config ใน 0012) หัวหน้าสายแก้แผนที่ของสายตัวเองได้
// ไฟล์นี้ใช้ได้ทั้งสองฝั่ง: ชนิดข้อมูล การรวมค่าที่แก้ทับ และการตรวจค่าก่อนบันทึก
// ตัวอ่านฐานข้อมูลอยู่ที่ lib/catalog-server.ts ฝั่งเบราว์เซอร์ใช้ useCatalog() ใน components/catalog.tsx
export type Catalog = {
  skills: Skill[];
  years: YearGuide[];
  maps: Record<string, SkillMap>;
  edited: string[]; // key ที่ถูกแก้ทับจากหน้าเว็บ เช่น 'skills', 'map:embedded'
};

export const DEFAULT_CATALOG: Catalog = {
  skills: DEFAULT_SKILLS,
  years: DEFAULT_YEAR_GUIDE,
  maps: DEFAULT_SKILL_MAPS,
  edited: [],
};

export const LIMITS = {
  skills: 60,
  name: 80,
  verify: 400,
  courses: 8,
  focus: 120,
  nodes: 40,
  source: 200,
  note: 200,
};
const ID = /^[a-z0-9-]{1,40}$/;
type Result<T> = { ok: T } | { error: string };
const str = (v: unknown) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";

// รหัสของทักษะหรือหัวข้อที่เพิ่มใหม่จากหน้าเว็บ ใช้ตัวสุ่ม ไม่ตั้งจากชื่อ
// ถ้าเรียงเลข (skill-2, skill-3) ของที่เพิ่มใหม่อาจได้รหัสเดียวกับของที่เคยลบ แล้วรับระดับและห้องคุยของอันเก่ามาโดยไม่ตั้งใจ
// เรียกจาก event handler เท่านั้น ห้ามเรียกระหว่าง render
export function makeId(prefix: string, taken: Set<string>) {
  for (;;) {
    const id = `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
    if (!taken.has(id) && id !== ROOT_ID) return id;
  }
}

export function cleanSkills(v: unknown): Result<Skill[]> {
  if (!Array.isArray(v) || !v.length) return { error: "ต้องมีทักษะอย่างน้อยหนึ่งข้อ" };
  if (v.length > LIMITS.skills)
    return { error: `ทักษะมากเกิน ${LIMITS.skills} ข้อ` };
  const seen = new Set<string>();
  const out: Skill[] = [];
  for (const raw of v as Record<string, unknown>[]) {
    const id = str(raw?.id);
    const name = str(raw?.name).slice(0, LIMITS.name);
    if (!ID.test(id)) return { error: `รหัสทักษะ "${id}" ใช้ไม่ได้` };
    if (seen.has(id)) return { error: `รหัสทักษะ "${id}" ซ้ำ` };
    if (!name) return { error: "มีทักษะที่ยังไม่ได้ตั้งชื่อ" };
    seen.add(id);
    const verify = str(raw?.verify).slice(0, LIMITS.verify);
    const teach = str(raw?.teach).slice(0, LIMITS.verify);
    const courses = (Array.isArray(raw?.courses) ? raw.courses : [])
      .map(str)
      .filter((c) => /^\d{8}$/.test(c))
      .slice(0, LIMITS.courses);
    out.push({
      id,
      name,
      group: raw?.group === "special" ? "special" : "basic",
      ...(verify ? { verify } : {}),
      ...(teach ? { teach } : {}),
      ...(courses.length ? { courses: [...new Set(courses)] } : {}),
    });
  }
  if (!out.some((s) => s.group === "basic"))
    return { error: "ต้องมีทักษะพื้นฐานอย่างน้อยหนึ่งข้อ" };
  return { ok: out };
}

export function cleanYears(v: unknown): Result<YearGuide[]> {
  if (!Array.isArray(v)) return { error: "รูปแบบแนวทางรายปีไม่ถูกต้อง" };
  const out: YearGuide[] = [];
  for (const year of [1, 2, 3, 4] as const) {
    const raw = (v as Record<string, unknown>[]).find((g) => g?.year === year);
    if (!raw) return { error: `ไม่มีข้อมูลของปี ${year}` };
    const skills = (Array.isArray(raw.skills) ? raw.skills : [])
      .map(str)
      .filter((id) => ID.test(id));
    const trackNodes = Math.min(
      30,
      Math.max(0, Math.round(Number(raw.trackNodes) || 0)),
    );
    out.push({
      year,
      focus: str(raw.focus).slice(0, LIMITS.focus),
      skills: [...new Set(skills)].slice(0, LIMITS.skills),
      trackNodes,
    });
  }
  return { ok: out };
}

// แผนที่ของสายหนึ่ง: โหนดเริ่ม "พื้นฐานของแล็บ" ถูกใส่ให้เสมอ ทุกหัวข้อต้องต่อจากอะไรสักอย่าง และห้ามมีวงวน
export function cleanMap(v: unknown): Result<SkillMap> {
  const raw = v as { source?: unknown; nodes?: unknown };
  if (!raw || !Array.isArray(raw.nodes)) return { error: "รูปแบบแผนที่ไม่ถูกต้อง" };
  const root = DEFAULT_SKILL_MAPS.embedded.nodes.find((n) => n.id === ROOT_ID)!;
  const nodes: MapNode[] = [root];
  const seen = new Set<string>([ROOT_ID]);
  for (const r of raw.nodes as Record<string, unknown>[]) {
    const id = str(r?.id);
    if (id === ROOT_ID) continue;
    const name = str(r?.name).slice(0, LIMITS.name);
    if (!ID.test(id)) return { error: `รหัสหัวข้อ "${id}" ใช้ไม่ได้` };
    if (seen.has(id)) return { error: `รหัสหัวข้อ "${id}" ซ้ำ` };
    if (!name) return { error: "มีหัวข้อที่ยังไม่ได้ตั้งชื่อ" };
    seen.add(id);
    const note = str(r?.note).slice(0, LIMITS.note);
    nodes.push({
      id,
      name,
      after: (Array.isArray(r?.after) ? r.after : []).map(str),
      ...(note ? { note } : {}),
    });
  }
  if (nodes.length < 2) return { error: "ต้องมีหัวข้ออย่างน้อยหนึ่งหัวข้อ" };
  if (nodes.length > LIMITS.nodes + 1)
    return { error: `หัวข้อมากเกิน ${LIMITS.nodes}` };
  for (const n of nodes) {
    if (n.id === ROOT_ID) continue;
    n.after = [...new Set(n.after.filter((a) => seen.has(a) && a !== n.id))];
    if (!n.after.length) n.after = [ROOT_ID];
  }
  const map: SkillMap = {
    source: str(raw.source).slice(0, LIMITS.source),
    nodes,
  };
  try {
    stagesOf(map);
  } catch {
    return {
      error:
        'หัวข้อต่อกันเป็นวงวน (ก ต้องรู้ ข ก่อน และ ข ต้องรู้ ก ก่อน) แก้ "ต้องรู้ก่อน" ให้ไม่วน',
    };
  }
  return { ok: map };
}

// รวมค่าที่แก้ทับจากฐานข้อมูลเข้ากับค่าตั้งต้น แถวที่รูปแบบผิดถูกข้าม เว็บจึงไม่ล่มเพราะข้อมูลในตาราง
export function buildCatalog(rows: { key: string; value: unknown }[]): Catalog {
  const c: Catalog = {
    skills: DEFAULT_SKILLS,
    years: DEFAULT_YEAR_GUIDE,
    maps: { ...DEFAULT_SKILL_MAPS },
    edited: [],
  };
  for (const { key, value } of rows) {
    const r =
      key === "skills"
        ? cleanSkills(value)
        : key === "years"
          ? cleanYears(value)
          : key.startsWith("map:")
            ? cleanMap(value)
            : null;
    if (!r || "error" in r) continue;
    if (key === "skills") c.skills = r.ok as Skill[];
    else if (key === "years") c.years = r.ok as YearGuide[];
    else c.maps[key.slice(4)] = r.ok as SkillMap;
    c.edited.push(key);
  }
  return c;
}
