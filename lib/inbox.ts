import { courseByCode, courseName } from "@/lib/courses";
import { sampleOn } from "@/lib/sample-mode";
import type { Catalog } from "@/lib/catalog";
import type { Project } from "@/lib/project-format";
import { dayKey } from "@/lib/thai-date";
import {
  STATUS_LABEL,
  targetHref,
  targetLabel,
  type Evidence,
} from "@/lib/evidence-format";
import {
  dateParts,
  hasStarted,
  isUpcoming,
  timeRange,
  type SessionItem,
} from "@/lib/session-format";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// "ของฉันตอนนี้" บนหน้าแรก: เรื่องที่เกี่ยวกับตัวเองและควรรู้หรือควรทำต่อ
// คำนวณจากข้อมูลที่มีอยู่ทุกครั้งที่เปิดหน้า ไม่มีตารางแจ้งเตือนแยก จึงไม่มีสถานะอ่านแล้วหรือยัง
// ของที่เก่ากว่า RECENT_DAYS วันไม่แสดง
export type InboxItem = {
  key: string;
  icon: string;
  text: string;
  sub?: string;
  href: string;
  tone?: "ok" | "warn";
};
const RECENT_DAYS = 14;

// งานที่ทำแทนแล็บ (ตรวจผลงาน โต๊ะยืมคืน เรื่องที่แจ้งเข้ามา) แยกจากเรื่องของตัวเองในหน้าแรก
export const isDuty = (it: InboxItem) =>
  it.key.startsWith("review:") ||
  it.key === "report-open" ||
  it.href === "/inventory/desk";

// ชื่อและลิงก์ของเรื่องที่ห้องคุยผูกอยู่
function threadPlace(
  catalog: Catalog,
  target: string,
): { label: string; href: string } {
  const [kind, a] = target.split(":");
  if (kind === "course") {
    const c = courseByCode(a);
    return { label: c ? courseName(c) : a, href: `/courses/${a}` };
  }
  if (kind === "basic")
    return {
      label: catalog.skills.find((s) => s.id === a)?.name ?? a,
      href: `/skills/${a}`,
    };
  if (kind === "track")
    return { label: targetLabel(catalog, target), href: `/tracks/${a}` };
  if (kind === "project")
    return { label: "ห้องคุยของงาน", href: `/projects/${a}` };
  return { label: "ประกาศ", href: "/home" };
}

// คำตอบใหม่ในเธรดของโพสต์ที่ฉันเขียน
async function getReplies(userId: string, since: string) {
  if (!hasSupabase || !userId || (await sampleOn())) return [];
  const supabase = await createSupabaseServer();
  const { data: mine } = await supabase
    .from("notes")
    .select("id")
    .eq("author", userId)
    .is("parent_id", null)
    .order("created_at", { ascending: false })
    .limit(100);
  const ids = (mine ?? []).map((r) => r.id as number);
  if (!ids.length) return [];
  const { data } = await supabase
    .from("notes")
    .select("id, target, author_nick, created_at")
    .in("parent_id", ids)
    .neq("author", userId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as {
    id: number;
    target: string;
    author_nick: string;
    created_at: string;
  }[];
}

export async function getInbox(opts: {
  meId: string | null;
  userId: string;
  canReview: (target: string) => boolean; // กรรมการหรือหัวหน้าสายของหัวข้อนั้น
  sessions: SessionItem[];
  evidence: Evidence[]; // ของฉันทั้งหมด และถ้าเป็นกรรมการ รวมของคนอื่นที่รอตรวจ
  now: number;
  catalog: Catalog;
  projects: Project[];
  loans?: InboxItem[]; // เรื่องยืมคืนอุปกรณ์ จาก getLoanInbox (lib/inventory.ts)
}): Promise<InboxItem[]> {
  const { meId, userId, sessions, evidence, now, catalog } = opts;
  const since = new Date(now - RECENT_DAYS * 864e5).toISOString();
  const out: InboxItem[] = [];

  // รอบสอนที่ฉันสอนหรือลงชื่อไว้
  for (const s of sessions) {
    if (s.status !== "open" || !isUpcoming(s, now) || !meId) continue;
    const host = s.host === meId;
    if (!host && !s.people.some((p) => p.slug === meId)) continue;
    const d = dateParts(s.startsAt);
    out.push({
      key: `s${s.id}`,
      icon: "calendar",
      text: `${host ? "คุณสอน" : "ลงชื่อไว้"}: ${s.title}`,
      sub: `${hasStarted(s, now) ? "กำลังสอนอยู่" : `${d.weekday} ${d.day} ${d.month}`} ${timeRange(s)}${host ? ` ลงชื่อ ${s.people.length}/${s.seats}` : ""}`,
      href: "/sessions",
    });
  }
  // รอบที่ฉันสอนจบแล้วแต่ยังไม่ได้เช็กชื่อ
  for (const s of sessions) {
    if (
      s.status !== "open" ||
      isUpcoming(s, now) ||
      s.host !== meId ||
      !s.people.length
    )
      continue;
    if (s.people.some((p) => p.attended)) continue;
    out.push({
      key: `a${s.id}`,
      icon: "check",
      text: `เช็กชื่อรอบ ${s.title}`,
      sub: "คนที่มาจะได้ระดับกำลังเรียนในเรื่องนั้น",
      href: "/sessions",
      tone: "warn",
    });
  }

  out.push(...(opts.loans ?? []));

  // งานของแล็บที่ฉันอยู่ในทีมและกำลังทำ
  for (const p of opts.projects) {
    if (p.status !== "doing" || !meId) continue;
    if (p.lead !== meId && !p.people.some((x) => x.slug === meId)) continue;
    const late = p.due !== null && p.due < dayKey(now);
    out.push({
      key: `p${p.id}`,
      icon: "branch",
      text: `งาน: ${p.title}`,
      sub: p.due
        ? `${late ? "เลยกำหนดส่ง" : "กำหนดส่ง"} ${dateParts(`${p.due}T12:00:00+07:00`).short}`
        : p.lead === meId
          ? "คุณเป็นหัวหน้างาน"
          : undefined,
      href: `/projects/${p.id}`,
      tone: late ? "warn" : undefined,
    });
  }

  // ผลตรวจผลงานของฉัน
  for (const e of evidence) {
    if (
      e.person !== meId ||
      e.status === "pending" ||
      !e.reviewedAt ||
      e.reviewedAt < since
    )
      continue;
    out.push({
      key: `e${e.id}`,
      icon: e.status === "approved" ? "check" : "x",
      text: `${targetLabel(catalog, e.target)}: ${STATUS_LABEL[e.status]}`,
      sub: e.reviewNote || undefined,
      href: targetHref(e.target),
      tone: e.status === "approved" ? "ok" : "warn",
    });
  }
  const waiting = evidence.filter(
    (e) => e.person === meId && e.status === "pending",
  ).length;
  if (waiting)
    out.push({
      // จำนวนอยู่ใน key เพื่อให้กระดิ่งนับเป็นรายการใหม่เมื่อจำนวนเปลี่ยน
      key: `wait:${waiting}`,
      icon: "clock",
      text: `ผลงาน ${waiting} ชิ้นรอกรรมการตรวจ`,
      href: meId ? `/members/${meId}` : "/home",
    });

  // กรรมการและหัวหน้าสาย: ผลงานของคนอื่นที่รอตรวจ
  const todo = evidence.filter(
    (e) =>
      e.status === "pending" && e.person !== meId && opts.canReview(e.target),
  ).length;
  if (todo)
    out.push({
      key: `review:${todo}`,
      icon: "sliders",
      text: `มีผลงาน ${todo} ชิ้นรอคุณตรวจ`,
      href: "/manage/reviews",
      tone: "warn",
    });

  for (const r of await getReplies(userId, since)) {
    const place = threadPlace(catalog, r.target);
    out.push({
      key: `r${r.id}`,
      icon: "reply",
      text: `${r.author_nick || "สมาชิก"}ตอบโพสต์ของคุณ`,
      sub: place.label,
      href: place.href,
    });
  }
  return out;
}
