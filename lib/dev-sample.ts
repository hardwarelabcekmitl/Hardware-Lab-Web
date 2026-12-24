import { cache } from "react";
import {
  DEFAULT_LOAN_SETTINGS,
  type InvItem,
  type Loan,
} from "@/lib/inventory-format";
import { EMPTY_ROOM, type RoomDoc, type RoomItem } from "@/lib/room-format";
import type { WebFeature } from "@/lib/feature-format";
import type { Game } from "@/lib/game-format";
import type { Member as AuthMember } from "@/lib/auth";
import type { Grade } from "@/lib/courses";
import type { Level, Member, Skill } from "@/lib/data";
import { getMember } from "@/lib/auth";
import { SAMPLE_CERTIFIED, SAMPLE_PROFILE, pickDevMe } from "@/lib/dev-me";
import type { Person } from "@/lib/landing";
import { MOCKUP_LEAD_TRACK, mockupView, sampleOn } from "@/lib/sample-mode";
import { skipAuth } from "@/lib/supabase/env";
import { type LabEvent } from "@/lib/event-format";
import type { Evidence } from "@/lib/evidence-format";
import type { Guide } from "@/lib/guide-format";
import type { Role } from "@/lib/role-format";
import type { EventResponse, OpenEvent } from "@/lib/open-event-format";
import type { SkillHistory } from "@/lib/skill-log";
import type { AdminMember } from "@/lib/members-admin";
import type { Note } from "@/lib/notes";
import type { Project } from "@/lib/project-format";
import { getPublicData } from "@/lib/public-data";
import type { SessionItem } from "@/lib/session-format";
import type { SkillEvent } from "@/lib/skill-log";
import type { Report } from "@/lib/report-format";
import type { LabItems, LabLayout } from "@/lib/lab-format";

// ข้อมูลสมมติของหน้าหลังล็อกอิน ใช้เมื่อโหมดข้อมูลสมมติเปิด (lib/sample-mode.ts):
// ในเครื่องด้วย HWLAB_SKIP_AUTH=1 หรือบนเว็บจริงเมื่อสมาชิกเปิด Mockup ที่หน้า /mockup
//
// ชื่อเล่นและรูปมาจากหน้าสาธารณะจริง แต่ระดับทักษะ รอบสอน ผลงาน เกรด งาน และปฏิทิน เป็นของสมมติทั้งหมด
// สร้างจากชื่อด้วยสูตรคงที่ เปิดกี่ครั้งก็ได้ค่าเดิม แถบบนของเว็บบอกไว้ว่าเป็นโหมดตัวอย่าง
// บันทึกอะไรไม่ได้ในโหมดนี้ ทุก server action ปฏิเสธด้วย mockupBlock()
//
// ตั้งค่าเพิ่มได้ใน .env.local (เฉพาะในเครื่อง):
//   HWLAB_DEV_ROLE=committee (ค่าเริ่มต้น) | member | lead | manage     บทบาทของ "ฉัน" (lead = หัวหน้าสาย Embedded, manage = สมาชิกที่มีสิทธิ์ tab.manage)
//   HWLAB_DEV_EMPTY=1                                        แล็บที่ยังไม่มีใครกรอกอะไร ใช้ตรวจหน้าจอตอนไม่มีข้อมูล
//   HWLAB_DEV_SLUG=<ชื่อโปรไฟล์หรือเลข id ของการ์ด>               ให้ "ฉัน" เป็นการ์ดไหน ไม่ตั้ง = คนแรกเมื่อเรียงชื่อ
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const hash = (t: string) =>
  [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const iso = (t: number) => new Date(t).toISOString();
// แล็บว่าง: ทุกอย่างที่สมาชิกต้องกรอกเองยังไม่มี
export const sampleEmpty = process.env.HWLAB_DEV_EMPTY === "1";

export const sampleWorld = cache(async () => {
  const { people } = await getPublicData();
  // ในเครื่อง: การ์ดที่ตั้งไว้หรือคนแรก  Mockup บนเว็บจริง: การ์ดของคนที่ล็อกอินอยู่
  const member = skipAuth ? null : await getMember();
  const me = skipAuth ? pickDevMe(people) : (member?.personId ?? null);
  const others = [...people]
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"))
    .map((p) => p.id)
    .filter((s) => s !== me);
  return { me, others, userId: member?.userId ?? "dev" };
});

// โปรไฟล์สมมติของ "ฉัน" ถ้ายังไม่ได้เขียนโปรไฟล์จริง ใช้ในหน้าหลังล็อกอินเท่านั้น
// (หน้าสาธารณะอ่านจาก cache ที่ใช้ร่วมกันทุกคน จึงไม่ใส่ของสมมติที่นั่น)
export async function addSampleProfile<T extends Person>(
  people: T[],
): Promise<T[]> {
  if (sampleEmpty || !(await sampleOn())) return people;
  const { me } = await sampleWorld();
  return people.map((p) =>
    p.id === me && !p.profile
      ? { ...p, profile: SAMPLE_PROFILE, certified: SAMPLE_CERTIFIED }
      : p,
  );
}

export async function sampleMember(): Promise<AuthMember> {
  // มุมที่เลือกในหน้า /mockup มาก่อนค่าใน .env.local เพื่อให้ลองสลับมุมในเครื่องได้
  const role = (await mockupView()) ?? process.env.HWLAB_DEV_ROLE;
  const { me } = await sampleWorld();
  return {
    userId: "dev",
    studentId: "00000000",
    email: "dev@kmitl.ac.th",
    nickname: "ทดสอบ",
    year: "3",
    personId: me,
    roomAccess: true,
    loanBlocked: false,
    leadTracks: role === "lead" ? [MOCKUP_LEAD_TRACK] : [],
    perms:
      role === "member" || role === "lead"
        ? []
        : role === "manage"
          ? // HWLAB_DEV_PERMS=events.manage,posts.manage เพิ่มสิทธิ์ให้มุมนี้ ใช้ลองว่าแต่ละสิทธิ์เห็นอะไร
            [
              "tab.manage",
              ...(process.env.HWLAB_DEV_PERMS ?? "").split(",").filter(Boolean),
            ]
          : ["all"],
  };
}

// ระดับทักษะ สาย และเรื่องที่อยากเรียนของทุกคน คนราวหนึ่งในห้ายังไม่ได้เริ่ม
export function applySampleSkills(members: Member[], skills: Skill[]) {
  if (sampleEmpty) return;
  const tracks = [
    "embedded",
    "pcb",
    "iot",
    "frontend",
    "embedded",
    "business-analyst",
    "fpga",
    "embedded",
    null,
    null,
  ];
  for (const m of members) {
    const k = hash(m.id);
    if (k % 5 === 0) continue;
    const yr = Number(/\d/.exec(m.year)?.[0] ?? 5);
    skills.forEach((s, i) => {
      const r =
        (hash(m.id + s.id) % 10) +
        yr * 1.5 -
        (s.group === "special" ? 5 : 0) -
        i * 0.3;
      const lv = r > 11 ? 3 : r > 7.5 ? 2 : r > 5 ? 1 : 0;
      if (lv) m.skills[s.id] = lv as Level;
      // ราวหนึ่งในสามของระดับทำได้เองและสอนได้ ผ่านการตรวจแล้ว
      const h = hash(s.id + m.id);
      if (lv >= 2 && h % 3 === 0)
        (m.verified ??= {})[s.id] = (h % 2 && lv === 3 ? 3 : 2) as 2 | 3;
      if (lv >= 2 && h % 11 === 0)
        (m.notes ??= {})[s.id] =
          "ตัวอย่าง: เคยทำในงานของวิชา และช่วยเพื่อนแก้ปัญหาเรื่องนี้ได้";
    });
    if (k % 17 === 0 && skills[1]) {
      // ตัวอย่างของทักษะที่กรรมการปรับระดับไว้
      m.skills[skills[1].id] = 1;
      (m.caps ??= {})[skills[1].id] = 1;
      if (m.verified) delete m.verified[skills[1].id];
    }
    if (!Object.keys(m.skills).length && skills[0]) m.skills[skills[0].id] = 1;
    m.track = tracks[k % tracks.length];
    m.want = skills.filter((_, i) => (k + i) % 6 === 0).map((s) => s.id);
    if (k % 3 === 0) m.consult = "ตัวอย่าง: ถามเรื่องบัดกรีและการอ่าน datasheet ได้";
  }
}

export async function sampleSessions(now: number): Promise<SessionItem[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const [a = "x", b = "x", c = "x"] = others;
  // เวลา 13:00 ตามเวลาไทย ของวันที่ห่างจากวันนี้ตามจำนวนวันที่ระบุ
  const at = (days: number) =>
    iso(Math.floor((now + 7 * HOUR) / DAY) * DAY + days * DAY + 6 * HOUR);
  return [
    {
      id: 1,
      title: "บัดกรี header ให้สวยใน 1 ชั่วโมง (ตัวอย่าง)",
      topic: "skill:solder",
      detail: "เอาบอร์ดมาเอง แล็บมีหัวแร้งให้",
      startsAt: at(-2),
      minutes: 120,
      place: "ห้องแล็บ",
      seats: 6,
      host: me ?? a,
      status: "open",
      people: [
        { slug: a, attended: true },
        { slug: b, attended: false },
      ],
    },
    {
      id: 2,
      title: "เริ่ม STM32 ด้วย CubeIDE (ตัวอย่าง)",
      topic: "skill:stm32",
      detail: "ลงโปรแกรมมาก่อน",
      startsAt: at(2),
      minutes: 180,
      place: "ออนไลน์",
      seats: 10,
      host: a,
      status: "open",
      people: me
        ? [
            { slug: me, attended: false },
            { slug: c, attended: false },
          ]
        : [],
    },
    {
      id: 3,
      title: "อ่าน datasheet แบบเร็ว (ตัวอย่าง)",
      topic: "skill:datasheet",
      detail: "",
      startsAt: at(5),
      minutes: 90,
      place: "ห้องแล็บ",
      seats: 2,
      host: b,
      status: "open",
      people: [
        { slug: a, attended: false },
        { slug: c, attended: false },
      ],
    },
    {
      id: 4,
      title: "รอบที่ยกเลิก (ตัวอย่าง)",
      topic: null,
      detail: "",
      startsAt: at(8),
      minutes: 60,
      place: "",
      seats: 5,
      host: a,
      status: "cancelled",
      people: [],
    },
  ];
}

export async function sampleEvidence(opts: {
  prefix?: string;
  person?: string;
  status?: Evidence["status"];
}): Promise<Evidence[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const [a = "x", b = "x"] = others;
  const t = iso(Date.now() - 2 * DAY);
  const mine = me ?? a;
  const all: Evidence[] = [
    {
      id: 1,
      person: mine,
      target: "track:embedded:c",
      level: 2,
      kind: "work",
      photos: [],
      url: "https://github.com/example/c-lab",
      note: "",
      status: "approved",
      reviewNote: "โค้ดอ่านง่าย",
      reviewer: a,
      createdAt: t,
      reviewedAt: t,
    },
    {
      id: 2,
      person: mine,
      target: "track:embedded:gpio",
      level: 2,
      kind: "work",
      photos: [],
      url: "https://example.com/video",
      note: "ไฟกระพริบตามปุ่ม",
      status: "pending",
      reviewNote: "",
      reviewer: null,
      createdAt: t,
      reviewedAt: null,
    },
    {
      id: 3,
      person: mine,
      target: "skill:solder",
      level: 2,
      kind: "work",
      photos: ["/landing/hero-bench.jpg"],
      url: "",
      note: "",
      status: "rejected",
      reviewNote: "รอยบัดกรีขา 3 กับ 4 ติดกัน ลองใหม่",
      reviewer: a,
      createdAt: t,
      reviewedAt: t,
    },
    {
      id: 4,
      person: a,
      target: "skill:mcu",
      level: 3,
      kind: "work",
      photos: [],
      url: "https://github.com/example/mcu",
      note: "สอนน้องปี 2 มาแล้ว",
      status: "pending",
      reviewNote: "",
      reviewer: null,
      createdAt: t,
      reviewedAt: null,
    },
    {
      id: 5,
      person: b,
      target: "track:embedded:timer",
      level: 2,
      kind: "inperson",
      photos: [],
      url: "",
      note: "ว่างวันพุธหลังบ่ายสาม (ตัวอย่าง)",
      status: "pending",
      reviewNote: "",
      reviewer: null,
      createdAt: t,
      reviewedAt: null,
    },
    {
      id: 6,
      person: b,
      target: "track:pcb:sch",
      level: 2,
      kind: "work",
      photos: [],
      url: "https://example.com/sch",
      note: "",
      status: "approved",
      reviewNote: "",
      reviewer: a,
      createdAt: t,
      reviewedAt: t,
    },
  ];
  return all.filter(
    (e) =>
      (!opts.prefix || e.target.startsWith(opts.prefix)) &&
      (!opts.person || e.person === opts.person) &&
      (!opts.status || e.status === opts.status),
  );
}

export async function sampleNotes(prefix: string): Promise<Note[]> {
  if (sampleEmpty) return [];
  const { me, others, userId } = await sampleWorld();
  const [a = "x"] = others;
  const { people } = await getPublicData();
  const nick = (id: string | null) =>
    people.find((p) => p.id === id)?.nick ?? "สมาชิก";
  const n = (
    id: number,
    target: string,
    parent: number | null,
    slug: string | null,
    body: string,
    minutesAgo: number,
  ): Note => ({
    id,
    target,
    parent_id: parent,
    body,
    author: slug === me ? userId : `sample-${slug}`,
    author_id: slug,
    author_nick: nick(slug),
    created_at: iso(Date.now() - minutesAgo * 60000),
  });
  const all = [
    n(
      1,
      "lab:announce",
      null,
      a,
      "เสาร์นี้ทำความสะอาดแล็บ 9 โมง ใครว่างมาช่วยกัน (ตัวอย่าง)",
      3000,
    ),
    n(2, "lab:announce", 1, me, "ไปครับ", 2900),
    n(
      3,
      "lab:announce",
      null,
      a,
      "เปิดรับรายการอุปกรณ์ที่อยากให้แล็บซื้อ ส่งได้ที่ https://example.com ภายในสิ้นเดือน (ตัวอย่าง)",
      200,
    ),
    n(
      4,
      "course:01076049",
      null,
      a,
      "lab สำคัญมาก ลองดูคลิปนี้ก่อนเข้าเรียน https://example.com/watch (ตัวอย่าง)",
      5000,
    ),
    n(
      5,
      "course:01076049",
      null,
      me,
      "สอบกลางภาคเน้น timer กับ interrupt\nทำ lab 3 กับ 4 ให้เข้าใจ",
      90,
    ),
    n(6, "course:01076049", 5, a, "สรุปของปีที่แล้ว https://example.com/notes", 60),
    n(
      7,
      "basic:solder",
      null,
      a,
      "คลิปสอนบัดกรีที่ดูแล้วเข้าใจ https://example.com/solder (ตัวอย่าง)",
      400,
    ),
    n(
      8,
      "track:embedded:gpio",
      null,
      a,
      "เริ่มจากไฟกระพริบก่อน แล้วค่อยต่อปุ่ม (ตัวอย่าง)",
      300,
    ),
    n(9, "project:1", null, me, "นัดคุยขอบเขตงานวันพุธ (ตัวอย่าง)", 500),
  ];
  return all.filter((x) => x.target.startsWith(prefix));
}

const GRADE_POOL: Grade[] = [
  "A",
  "B+",
  "B",
  "B",
  "C+",
  "C",
  "C",
  "D+",
  "F",
  "A",
];
export const sampleMyGrades = (): Record<string, Grade> =>
  sampleEmpty
    ? {}
    : {
        "01076107": "C",
        "01076108": "B",
        "01076101": "C",
        "01076112": "B",
        "01076113": "B",
        "01076103": "B+",
      };
export async function sampleAllGrades(): Promise<
  Record<string, Record<string, Grade>>
> {
  if (sampleEmpty) return {};
  const { others } = await sampleWorld();
  const out: Record<string, Record<string, Grade>> = {};
  others.slice(0, 24).forEach((slug, i) => {
    out[slug] = {
      "01076107": GRADE_POOL[i % 10],
      "01076108": GRADE_POOL[(i * 3) % 10],
      "01076112": GRADE_POOL[(i * 7) % 10],
    };
  });
  return out;
}

export async function sampleAdminMembers(): Promise<AdminMember[]> {
  const { people } = await getPublicData();
  const { me } = await sampleWorld();
  const list: AdminMember[] = [...people]
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"))
    .slice(0, 12)
    .map((p, i) => ({
      studentId: String(10000000 + i).replace(/^1/, "0"),
      email: `${String(10000000 + i).replace(/^1/, "0")}@kmitl.ac.th`,
      nickname: p.nick,
      year: String(p.year),
      committee: p.id === me || i === 3,
      roles:
        p.id === me || i === 3
          ? ["กรรมการ"]
          : i < 2
            ? ["ตัวอย่าง: ผู้ช่วยกรรมการ"]
            : [],
      slug: p.id,
      labs: p.labs,
      isPublic: i !== 5,
      leadTracks: i === 4 ? ["embedded", "iot"] : [],
      firstName: i % 2 === 0 ? "ชื่อจริง" : "",
      lastName: i % 2 === 0 ? "นามสกุล (ตัวอย่าง)" : "",
      roomAccess: i !== 6,
      loanBlocked: i === 7,
    }));
  list.push({
    studentId: "00000099",
    email: "00000099@kmitl.ac.th",
    nickname: "ตัวอย่างไม่มีการ์ด",
    year: "1",
    committee: false,
    roles: [],
    slug: null,
    firstName: "",
    lastName: "",
    roomAccess: true,
    loanBlocked: false,
    labs: ["hardware"],
    isPublic: false,
    leadTracks: [],
  });
  return list;
}

export async function sampleLeads(): Promise<Record<string, string[]>> {
  if (sampleEmpty) return {};
  const { me, others } = await sampleWorld();
  const out: Record<string, string[]> = {
    iot: others.slice(1, 2),
    pcb: others.slice(2, 3),
  };
  out.embedded =
    process.env.HWLAB_DEV_ROLE === "lead" && me ? [me] : others.slice(0, 1);
  return out;
}

export function sampleSkillLog(now: number): SkillEvent[] {
  if (sampleEmpty) return [];
  const out: SkillEvent[] = [];
  for (let w = 0; w < 12; w++) {
    const n = [0, 2, 5, 3, 0, 8, 12, 6, 4, 9, 14, 7][w];
    for (let i = 0; i < n; i++) {
      const k = hash(`${w}-${i}`);
      out.push({
        level: (k % 3) + 1,
        prev: k % 3,
        source: k % 5 === 0 ? "review" : k % 3 === 0 ? "session" : "self",
        at: iso(now - (11 - w) * 7 * DAY - (k % 5) * HOUR),
      });
    }
  }
  return out;
}

export function sampleEvents(from: number, to: number): LabEvent[] {
  if (sampleEmpty) return [];
  const now = Date.now();
  const day = (d: number, h = 9) =>
    iso(Math.floor((now + d * DAY) / DAY) * DAY + (h - 7) * HOUR);
  const all: LabEvent[] = [
    {
      id: 1,
      title: "ประชุมกรรมการแล็บ (ตัวอย่าง)",
      kind: "meeting",
      startsAt: day(2, 17),
      endsAt: day(2, 18),
      allDay: false,
      place: "ห้องแล็บ",
      detail: "วาระ: แผนเทอมหน้า",
    },
    {
      id: 2,
      title: "ปิดแล็บช่วงสอบ (ตัวอย่าง)",
      kind: "closed",
      startsAt: day(6, 7),
      endsAt: day(9, 7),
      allDay: true,
      place: "",
      detail: "",
    },
    {
      id: 3,
      title: "วันสุดท้ายส่งชื่อทีมแข่ง (ตัวอย่าง)",
      kind: "deadline",
      startsAt: day(4, 23),
      endsAt: null,
      allDay: false,
      place: "",
      detail: "ส่งชื่อทีมและหัวข้อ",
    },
    {
      id: 4,
      title: "ทำความสะอาดแล็บ (ตัวอย่าง)",
      kind: "activity",
      startsAt: day(-3, 9),
      endsAt: day(-3, 12),
      allDay: false,
      place: "ห้องแล็บ",
      detail: "",
    },
    {
      id: 5,
      title: "Hardware Training (ตัวอย่าง)",
      kind: "activity",
      startsAt: day(15, 9),
      endsAt: day(16, 16),
      allDay: false,
      place: "ห้องแล็บ",
      detail: "",
    },
  ];
  return all
    .filter(
      (e) =>
        new Date(e.startsAt).getTime() < to &&
        new Date(e.endsAt ?? e.startsAt).getTime() >= from,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export async function sampleProjects(): Promise<Project[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const [a = "x", b = "x", c = "x", d = "x"] = others;
  const t = iso(Date.now() - DAY);
  const due = (days: number) => iso(Date.now() + days * DAY).slice(0, 10);
  return [
    {
      id: 1,
      title: "บอร์ดวัดคุณภาพอากาศให้ห้องเรียน (ตัวอย่าง)",
      kind: "client",
      status: "doing",
      summary: "ออกแบบบอร์ดเซนเซอร์ PM2.5 พร้อมจอแสดงผล 5 ชุด",
      detail: "ขอบเขต: วงจร PCB และ firmware ส่งมอบพร้อมคู่มือ",
      partner: "ภาควิชา (ตัวอย่าง)",
      lead: me ?? a,
      due: due(20),
      links: [{ label: "ไฟล์ออกแบบ", url: "https://example.com/files" }],
      people: [
        { slug: a, role: "PCB" },
        { slug: b, role: "Firmware" },
      ],
      updatedAt: t,
    },
    {
      id: 2,
      title: "ทีมแข่งหุ่นยนต์เดินตามเส้น (ตัวอย่าง)",
      kind: "competition",
      status: "idea",
      summary: "รวมทีม 3 ถึง 4 คน ลงแข่งรายการต้นปีหน้า",
      detail: "",
      partner: "",
      lead: a,
      due: null,
      links: [],
      people: [{ slug: c, role: "" }],
      updatedAt: t,
    },
    {
      id: 3,
      title: "จัดระเบียบตู้อุปกรณ์และทำรายการ (ตัวอย่าง)",
      kind: "internal",
      status: "idea",
      summary: "นับของทั้งแล็บ ติดป้าย และทำรายการในเว็บ",
      detail: "",
      partner: "",
      lead: b,
      due: due(40),
      links: [],
      people: [],
      updatedAt: t,
    },
    {
      id: 4,
      title: "Hardware Training 2026 (ตัวอย่าง)",
      kind: "activity",
      status: "done",
      summary: "สอนพื้นฐานให้สมาชิกใหม่ 2 วัน",
      detail: "",
      partner: "",
      lead: c,
      due: null,
      links: [],
      people: [
        { slug: a, role: "วิทยากร" },
        { slug: d, role: "วิทยากร" },
        ...(me ? [{ slug: me, role: "ประสานงาน" }] : []),
      ],
      updatedAt: t,
    },
    {
      id: 5,
      title: "ระบบจองเครื่องพิมพ์สามมิติ (ตัวอย่าง)",
      kind: "internal",
      status: "dropped",
      summary: "พักไว้ รอเครื่องใหม่",
      detail: "",
      partner: "",
      lead: d,
      due: null,
      links: [],
      people: [],
      updatedAt: t,
    },
  ];
}

// คู่มือตัวอย่าง ใช้ดูหน้ารายการ หน้าอ่าน และการแสดงผลของหัวข้อ รายการ โค้ด และรูป
export async function sampleGuides(): Promise<Guide[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const [a = null, b = null] = others;
  const t = (days: number) => iso(Date.now() - days * DAY);
  const base = { audience: "members" as const, updatedBy: null };
  return [
    {
      ...base,
      id: 1,
      title: "ตั้งค่า STM32CubeIDE ครั้งแรก (ตัวอย่าง)",
      kind: "howto",
      about: "skill:mcu",
      summary: "ติดตั้งโปรแกรม สร้างโปรเจกต์แรก และอัปโหลดลงบอร์ด Nucleo",
      body: `## ใช้เมื่อไร
เริ่มเขียนโปรแกรมบนบอร์ด STM32 เป็นครั้งแรก ใช้เวลาราว 30 นาที

## สิ่งที่ต้องมี
- บอร์ด Nucleo และสาย USB ที่ส่งข้อมูลได้
- บัญชีของ ST สำหรับดาวน์โหลดโปรแกรม

## ขั้นตอน
1. ติดตั้ง **STM32CubeIDE** จาก https://www.st.com
2. สร้างโปรเจกต์ใหม่ เลือกบอร์ดจากแท็บ Board Selector
3. เปิดไฟล์ \`main.c\` แล้วเพิ่มโค้ดในลูปหลัก

\`\`\`
HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
HAL_Delay(500);
\`\`\`

![โต๊ะทำงานในแล็บ](/landing/hero-bench.jpg)

## ข้อควรระวัง
- สาย USB ที่ชาร์จได้อย่างเดียวจะทำให้โปรแกรมหาบอร์ดไม่พบ
`,
      author: a,
      createdAt: t(20),
      updatedAt: t(3),
    },
    {
      ...base,
      id: 2,
      title: "บทเรียนจาก Hardware Training 2026 (ตัวอย่าง)",
      kind: "lesson",
      about: "project:4",
      summary: "สิ่งที่ได้ผลและไม่ได้ผลจากการสอนพื้นฐานสองวัน",
      body: `## งานนี้คืออะไร
สอนพื้นฐานให้สมาชิกใหม่สองวัน

## สิ่งที่ได้ผล
- แบ่งกลุ่มละสี่คนต่อรุ่นพี่หนึ่งคน

## สิ่งที่ไม่ได้ผล
- หัวแร้งมีไม่พอ ต้องรอคิวนาน

## ถ้าทำอีกครั้งจะเปลี่ยนอะไร
- นับอุปกรณ์ก่อนวันงานหนึ่งสัปดาห์
`,
      author: me ?? a,
      createdAt: t(9),
      updatedAt: t(9),
    },
    {
      ...base,
      id: 3,
      title: "ขั้นตอนเปิดและปิดแล็บ (ตัวอย่าง)",
      kind: "handbook",
      about: null,
      summary: "สิ่งที่ต้องตรวจก่อนออกจากห้อง",
      body: `## เรื่องนี้ใช้เมื่อไร
ทุกครั้งที่เป็นคนสุดท้ายที่ออกจากแล็บ

## ขั้นตอน
1. ถอดปลั๊กหัวแร้งและแหล่งจ่ายไฟทุกตัว
2. ปิดแอร์และไฟ
3. ล็อกประตู
`,
      author: b,
      createdAt: t(40),
      updatedAt: t(30),
    },
    {
      ...base,
      id: 4,
      audience: "committee",
      title: "ส่งต่องานกรรมการรุ่นถัดไป (ตัวอย่าง)",
      kind: "handbook",
      about: null,
      summary: "บัญชีที่แล็บใช้ ผู้ถือ และสิ่งที่ต้องโอนเมื่อเปลี่ยนรุ่น",
      body: `## เรื่องนี้ใช้เมื่อไร
ช่วงเปลี่ยนชุดกรรมการทุกปีการศึกษา

## ขั้นตอน
1. โอนสิทธิ์ผู้ดูแลของบัญชีแล็บให้กรรมการชุดใหม่
2. ตั้งกรรมการชุดใหม่ในหน้าจัดการสมาชิก
`,
      author: a,
      createdAt: t(60),
      updatedAt: t(60),
    },
  ];
}

// ประวัติระดับทักษะตัวอย่างของสมาชิกหนึ่งคน
export async function sampleSkillHistory(
  person: string,
): Promise<SkillHistory[]> {
  if (sampleEmpty) return [];
  const { others } = await sampleWorld();
  const by = others.find((s) => s !== person) ?? null;
  const t = (days: number) => iso(Date.now() - days * DAY);
  return [
    {
      skill: "solder",
      level: 1,
      prev: 3,
      source: "admin",
      note: "ดูตอนทำงานจริงแล้วยังต้องฝึกเพิ่ม (ตัวอย่าง)",
      by,
      at: t(2),
    },
    {
      skill: "multimeter",
      level: 2,
      prev: 1,
      source: "review",
      note: "",
      by,
      at: t(6),
    },
    {
      skill: "breadboard",
      level: 2,
      prev: 0,
      source: "self",
      note: "",
      by: null,
      at: t(15),
    },
  ];
}

// อีเวนต์รับสมัครสมมติของหน้าจัดการอีเวนต์ (/manage/events) ชื่อและเนื้อหาเป็นข้อความตัวอย่าง ไม่ใช่รายการจริง
const SAMPLE_EVENT_ID = "00000000-0000-4000-8000-000000000001";
export function sampleOpenEvents(): (OpenEvent & { responses: number })[] {
  if (sampleEmpty) return [];
  const now = Date.now();
  return [
    {
      id: SAMPLE_EVENT_ID,
      slug: "sample-open-call",
      title: "ตัวอย่าง รับสมัครสมาชิกใหม่",
      tag: "รับสมาชิกใหม่",
      detail:
        "ข้อความตัวอย่าง อธิบายว่า รับสมัครเพื่ออะไร และ ผู้สมัครจะได้ทำอะไร\n\nอ่านเพิ่มที่ [ลิงก์ตัวอย่าง](https://example.com)",
      gallery: [],
      links: [],
      fields: [
        {
          id: "fname01",
          type: "short",
          label: "ชื่อเล่น",
          column: "ชื่อเล่น",
          required: true,
        },
        {
          id: "fyear01",
          type: "choice",
          label: "ชั้นปี",
          column: "ชั้นปี",
          required: true,
          options: ["ปี 1", "ปี 2", "ปี 3", "ปี 4"],
        },
        {
          id: "fwhy001",
          type: "long",
          label: "เหตุผลที่สมัคร",
          column: "เหตุผล",
          required: false,
        },
        {
          id: "fwork01",
          type: "file",
          label: "ผลงาน (ไม่บังคับ)",
          column: "ไฟล์ผลงาน",
          required: false,
        },
      ],
      closesAt: iso(now + 14 * DAY),
      accepting: true,
      isPublic: true,
      kmitlOnly: true,
      onePerAccount: true,
      allowEdit: true,
      doneMessage: "",
      responses: 3,
    },
  ];
}
export function sampleEventResponses(eventId: string): EventResponse[] {
  if (eventId !== SAMPLE_EVENT_ID || sampleEmpty) return [];
  const now = Date.now();
  return ["ตัวอย่าง ก", "ตัวอย่าง ข", "ตัวอย่าง ค"].map((name, i) => ({
    id: `00000000-0000-4000-8000-00000000010${i}`,
    createdAt: iso(now - (3 - i) * DAY),
    email: `sample${i + 1}@kmitl.ac.th`,
    ...(i === 0 ? { updatedAt: iso(now - DAY) } : {}),
    answers: {
      fname01: name,
      fyear01: `ปี ${i + 1}`,
      ...(i === 1 ? { fwhy001: "คำตอบตัวอย่าง" } : {}),
    },
  }));
}

// role สมมติของหน้า /manage/roles (lib/roles.ts) ชื่อเป็นตัวอย่าง ไม่ใช่ role จริงของแล็บ
export async function sampleRoles(): Promise<Role[]> {
  const { me, others } = await sampleWorld();
  const now = Date.now();
  return [
    {
      key: "committee",
      name: "กรรมการ",
      description: "ทำได้ทุกอย่างในเว็บ รวมถึงจัดการ role",
      perms: ["all"],
      builtin: true,
      members: (me ? [me] : []).concat(others.slice(3, 4)).map((id) => ({
        id,
        grantedBy: null,
        grantedAt: iso(now - 30 * DAY),
      })),
    },
    {
      key: "member",
      name: "สมาชิก",
      description: "สมาชิกทุกคนในรายชื่ออยู่ใน role นี้อัตโนมัติ",
      perms: [],
      builtin: true,
      members: [],
    },
    {
      key: "r-sample1",
      name: "ตัวอย่าง: ผู้ช่วยกรรมการ",
      description: "role ตัวอย่างในโหมดข้อมูลสมมติ",
      perms: ["tab.manage"],
      builtin: false,
      members: others.slice(0, 2).map((id, i) => ({
        id,
        grantedBy: me,
        grantedAt: iso(now - (i + 1) * DAY),
      })),
    },
    {
      key: "r-sample2",
      name: "ตัวอย่าง: role ที่ยังไม่มีคน",
      description: "",
      perms: [],
      builtin: false,
      members: [],
    },
  ];
}

// บอร์ดเกมสมมติของหน้าจัดการบอร์ดเกม (/manage/games) ชื่อเป็นคำอธิบายแนวเกม ไม่ใช่เกมที่แล็บมีจริง
export function sampleGames(): Game[] {
  if (sampleEmpty) return [];
  const rows: [
    string,
    number,
    number,
    number,
    string[],
    Game["level"],
    string,
  ][] = [
    ["เกมปาร์ตี้ทายคำ (ตัวอย่าง)", 4, 10, 20, ["ปาร์ตี้", "ทายคำ"], "easy", "ไทย"],
    ["เกมวางแผนสร้างเมือง (ตัวอย่าง)", 2, 4, 60, ["วางแผน"], "medium", "อังกฤษ"],
    [
      "เกมร่วมมือกันหนีออกจากห้อง (ตัวอย่าง)",
      1,
      5,
      45,
      ["ร่วมมือ", "ไขปริศนา"],
      "medium",
      "ไม่ต้องอ่าน",
    ],
    ["เกมไพ่สองคน (ตัวอย่าง)", 2, 2, 15, ["ไพ่"], "easy", "ไม่ต้องอ่าน"],
    [
      "เกมจัดการทรัพยากร (ตัวอย่าง)",
      3,
      5,
      120,
      ["วางแผน", "เศรษฐกิจ"],
      "hard",
      "อังกฤษ",
    ],
  ];
  return rows.map(
    ([name, playersMin, playersMax, minutes, tags, level, language], i) => ({
      id: i + 1,
      name,
      playersMin,
      playersMax,
      minutes,
      tags,
      level,
      language,
      copies: i === 0 ? 2 : 1,
      summary: "ข้อความตัวอย่าง: สรุปสั้น ๆ ว่าเกมนี้เล่นอย่างไร และเหมาะกับวงแบบไหน",
      isPublic: i !== 4,
    }),
  );
}

// รายการฟีเจอร์ของเว็บสมมติ สำหรับหน้า /features ในโหมดตัวอย่าง
export function sampleFeatures(): WebFeature[] {
  if (sampleEmpty) return [];
  const rows: [string, string, WebFeature["status"], string?][] = [
    ["รอบสอน (ตัวอย่าง)", "เปิดรอบสอน ลงชื่อ และเช็กชื่อ", "live", "/sessions"],
    ["ปฏิทินแล็บ (ตัวอย่าง)", "กิจกรรมและกำหนดส่งในปฏิทินเดียว", "live", "/calendar"],
    ["ยืมคืนอุปกรณ์ (ตัวอย่าง)", "ขอยืมและอนุมัติผ่านเว็บ เขียนแล้ว รอนำขึ้นเว็บ", "building"],
    ["จองคิวเครื่องพิมพ์ 3 มิติ (ตัวอย่าง)", "จองช่วงเวลาใช้เครื่อง", "planned"],
    ["ควบคุมอุปกรณ์ในห้อง (ตัวอย่าง)", "เปิดปิดไฟจากเว็บ ยังไม่ได้ตัดสินใจ", "idea"],
  ];
  return rows.map(([title, detail, status, href], i) => ({
    id: i + 1,
    title,
    detail,
    status,
    href,
    owner: i === 2 ? "กัตจัง" : "",
  }));
}

// ทะเบียนอุปกรณ์และการยืมคืนตัวอย่าง รหัสตำแหน่งในนี้เป็นตัวอย่างเท่านั้น รูปแบบจริงแล็บเป็นคนกำหนด
const SAMPLE_ITEMS: InvItem[] = [
  ["MM-01", "มัลติมิเตอร์ดิจิทัล (ตัวอย่าง)", "เครื่องมือวัด", "tool", 4, "เครื่อง", "A-1"],
  [
    "SC-01",
    "ออสซิลโลสโคป 2 ช่อง (ตัวอย่าง)",
    "เครื่องมือวัด",
    "tool",
    1,
    "เครื่อง",
    "A-2",
  ],
  ["SD-01", "หัวแร้งบัดกรี 60W (ตัวอย่าง)", "เครื่องมือช่าง", "tool", 6, "ด้าม", "B-1"],
  [
    "NU-01",
    "บอร์ด Nucleo-F411RE (ตัวอย่าง)",
    "บอร์ดพัฒนา",
    "tool",
    8,
    "บอร์ด",
    "C-1",
  ],
  ["JW-01", "สาย jumper ผู้-ผู้ (ตัวอย่าง)", "ชิ้นส่วน", "tool", 200, "เส้น", "C-2"],
  [null, "ตัวต้านทาน 10k 1/4W (ตัวอย่าง)", "ชิ้นส่วน", "consumable", 340, "ตัว", "D-3"],
  [
    null,
    "ตะกั่วบัดกรี 0.8 มม. (ตัวอย่าง)",
    "ของสิ้นเปลือง",
    "consumable",
    3,
    "ม้วน",
    "B-1",
  ],
  [
    "PS-01",
    "แหล่งจ่ายไฟปรับค่าได้ (ตัวอย่าง)",
    "เครื่องมือวัด",
    "tool",
    2,
    "เครื่อง",
    "A-2",
  ],
].map(([code, name, category, kind, qty, unit, location], i) => ({
  id: i + 1,
  code: code as string | null,
  name: name as string,
  category: category as string,
  kind: kind as InvItem["kind"],
  qty: qty as number,
  unit: unit as string,
  location: location as string,
  status: i === 7 ? "repair" : "ok",
  outsidersOk: i !== 1 && i !== 3,
  inRoomOnly: i === 1,
  note: "",
}));

export async function sampleLoans(now: number): Promise<Loan[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const [a = "x", b = "x", c = "x"] = others;
  const mine = me ?? a;
  const at = (days: number) => iso(now + days * DAY);
  const base = {
    ext: null,
    projectId: null,
    purpose: "",
    approvedBy: null,
    decisionNote: "",
    outPhotos: [],
    dueAt: null,
    renewals: 0,
    returnedAt: null,
    receivedBy: null,
    returnQty: null,
    returnState: null,
    returnNote: "",
    returnPhotos: [],
  } satisfies Partial<Loan>;
  return [
    {
      ...base,
      id: 1,
      itemId: 4,
      kind: "borrow",
      qty: 1,
      borrower: mine,
      status: "out",
      requestedAt: at(-2),
      approvedBy: a,
      dueAt: at(1),
      projectId: 1,
      purpose: "ทำบอร์ดวัดคุณภาพอากาศ (ตัวอย่าง)",
    },
    {
      ...base,
      id: 2,
      itemId: 1,
      kind: "borrow",
      qty: 1,
      borrower: mine,
      status: "requested",
      requestedAt: at(-0.1),
      purpose: "วัดวงจรโปรเจกต์วิชา (ตัวอย่าง)",
    },
    {
      ...base,
      id: 3,
      itemId: 3,
      kind: "borrow",
      qty: 2,
      borrower: a,
      status: "requested",
      requestedAt: at(-0.2),
      purpose: "ใช้ในรอบสอนบัดกรี (ตัวอย่าง)",
    },
    {
      ...base,
      id: 4,
      itemId: 6,
      kind: "issue",
      qty: 20,
      borrower: b,
      status: "requested",
      requestedAt: at(-0.3),
    },
    {
      ...base,
      id: 5,
      itemId: 5,
      kind: "borrow",
      qty: 20,
      borrower: b,
      status: "out",
      requestedAt: at(-6),
      approvedBy: a,
      dueAt: at(-2),
      outPhotos: ["/landing/hero-bench.jpg"],
    },
    {
      ...base,
      id: 6,
      itemId: 1,
      kind: "borrow",
      qty: 1,
      borrower: null,
      ext: {
        name: "สมชาย ตัวอย่าง",
        studentId: "00000001",
        contact: "LINE: example",
        cardHeld: true,
      },
      status: "out",
      requestedAt: at(-1),
      approvedBy: a,
      dueAt: at(2),
    },
    {
      ...base,
      id: 7,
      itemId: 3,
      kind: "borrow",
      qty: 1,
      borrower: c,
      status: "returned",
      requestedAt: at(-9),
      approvedBy: a,
      dueAt: at(-6),
      returnedAt: at(-7),
      receivedBy: b,
      returnQty: 1,
      returnState: "ok",
    },
    {
      ...base,
      id: 8,
      itemId: 7,
      kind: "issue",
      qty: 1,
      borrower: c,
      status: "issued",
      requestedAt: at(-4),
      approvedBy: a,
    },
  ];
}

export async function sampleInventory(now: number) {
  if (sampleEmpty)
    return {
      items: [],
      locations: [],
      holders: [],
      settings: DEFAULT_LOAN_SETTINGS,
    };
  const loans = await sampleLoans(now);
  return {
    items: SAMPLE_ITEMS,
    locations: [
      ["A", "ตู้เหล็กสูง ฝั่งหน้าต่าง (ตัวอย่าง)", null],
      ["A-1", "ชั้น 1", "A"],
      ["A-2", "ชั้น 2", "A"],
      ["B", "ชั้นเครื่องมือข้างโต๊ะบัดกรี (ตัวอย่าง)", null],
      ["B-1", "ชั้น 1", "B"],
      ["C", "ตู้กระจกเตี้ย (ตัวอย่าง)", null],
      ["C-1", "ชั้น 1", "C"],
      ["C-2", "ชั้น 2", "C"],
      ["D", "ตู้ลิ้นชักชิ้นส่วน (ตัวอย่าง)", null],
      ["D-3", "ลิ้นชักแถว 3", "D"],
    ].map(([code, name, parent]) => ({
      code: code as string,
      name: name as string,
      parent: parent as string | null,
      note: "",
    })),
    holders: loans
      .filter((l) => l.status === "out")
      .map((l) => ({
        itemId: l.itemId,
        qty: l.qty,
        borrower: l.borrower,
        external: l.borrower === null,
        dueAt: l.dueAt,
      })),
    settings: DEFAULT_LOAN_SETTINGS,
  };
}

// ผังห้องตัวอย่าง: ของสมมติที่ผูกกับรหัสตำแหน่งตัวอย่างด้านบน ไม่ใช่ผังจริงของห้อง 503
export function sampleRoom(): RoomDoc {
  if (sampleEmpty) return EMPTY_ROOM;
  const rows: [
    RoomItem["type"],
    string,
    string,
    number,
    number,
    number,
    number,
  ][] = [
    ["door", "ประตูทางเข้า (ตัวอย่าง)", "", 0, 60, 10, 160],
    ["window", "หน้าต่าง (ตัวอย่าง)", "", 330, 590, 560, 10],
    ["tall", "ตู้เหล็กสูง ฝั่งหน้าต่าง (ตัวอย่าง)", "A", 10, 8, 90, 45],
    ["low", "ชั้นเครื่องมือข้างโต๊ะบัดกรี (ตัวอย่าง)", "B", 120, 8, 120, 45],
    ["glass", "ตู้กระจกเตี้ย (ตัวอย่าง)", "C", 260, 8, 90, 45],
    ["parts", "ตู้ลิ้นชักชิ้นส่วน (ตัวอย่าง)", "D", 370, 8, 90, 45],
    ["bench", "โต๊ะบัดกรี (ตัวอย่าง)", "", 985, 100, 60, 120],
    ["bigtable", "โต๊ะใหญ่ (ตัวอย่าง)", "", 470, 250, 180, 90],
    ["table", "โต๊ะทำงาน (ตัวอย่าง)", "", 700, 380, 150, 75],
    ["board", "ไวท์บอร์ด (ตัวอย่าง)", "", 220, 220, 60, 180],
    ["pile", "กองของรอคัดแยก (ตัวอย่าง)", "", 60, 420, 140, 120],
  ];
  const current = rows.map(([type, name, code, x, y, w, h], i) => ({
    id: i + 1,
    type,
    name,
    code,
    x,
    y,
    w,
    h,
    note: "",
  }));
  return { current, plan: [] };
}

// ผังห้องปฏิบัติการ 3 มิติตัวอย่าง: โต๊ะเรียงเป็นแถวแบบสมมติ ไม่ใช่ผังจริง
export function sampleLab(): LabLayout[] {
  if (sampleEmpty) return [];
  const make = (rows: number): LabItems => {
    const out: LabItems = {
      c1: { t: "tall", x: 3, z: 0.4, r: 0, w: 1.2, d: 0.45 },
      c2: { t: "glass", x: 4.5, z: 0.4, r: 0, w: 1.23, d: 0.45 },
      c3: { t: "shelf", x: 6, z: 0.4, r: 0, w: 0.6, d: 0.35 },
    };
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < 6; col++) {
        const [x, z] = [4 + col * 2.2, 3 + row * 2];
        out[`d${row}x${col}`] = { t: "desk", x, z, r: 0, w: 1.2, d: 0.7 };
        out[`s${row}x${col}`] = { t: "steel", x, z: z + 0.5, r: 180, w: 0.45, d: 0.5 };
      }
    return out;
  };
  return [
    { id: "s1", name: "สามแถว (ตัวอย่าง)", items: make(3), current: true },
    { id: "s2", name: "สองแถว (ตัวอย่าง)", items: make(2), current: false },
  ];
}

// รายการแจ้งปัญหาสมมติ สำหรับหน้า /report ในโหมดตัวอย่าง
export async function sampleReports(): Promise<Report[]> {
  if (sampleEmpty) return [];
  const { me, others } = await sampleWorld();
  const now = Date.now();
  const rows: [Report["kind"], string, string, Report["status"], string][] = [
    ["bug", "/inventory", "กดขอยืมแล้วปุ่มค้าง ไม่ขึ้นว่าส่งคำขอแล้วหรือยัง (ตัวอย่าง)", "open", ""],
    ["idea", "", "อยากให้ปฏิทินกรองเฉพาะกิจกรรมของสายตัวเองได้ (ตัวอย่าง)", "open", ""],
    ["bug", "/members", "ค้นชื่อภาษาอังกฤษแล้วไม่เจอ (ตัวอย่าง)", "doing", "รับเรื่องแล้ว กำลังดูตัวค้นหา (ตัวอย่าง)"],
    ["bug", "/home", "ลิงก์เปิดปฏิทินบนมือถือกดยาก (ตัวอย่าง)", "done", "ขยายพื้นที่กดแล้ว (ตัวอย่าง)"],
  ];
  return rows.map(([kind, page, detail, status, reply], i) => ({
    id: i + 1,
    by: i === 1 ? me : (others[i] ?? me),
    kind,
    page,
    detail,
    photos: [],
    agent: i === 0 ? "ตัวอย่าง: Chrome บน Android | จอ 390x844" : "",
    status,
    reply,
    createdAt: iso(now - (i + 1) * DAY),
    closedAt: status === "done" ? iso(now - DAY) : null,
  }));
}
