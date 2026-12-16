import { getMember } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { sampleOn } from "@/lib/sample-mode";
import { getCatalog } from "@/lib/catalog-server";
import { LEVELS } from "@/lib/data";
import { basicsDone, basicsOf, level, trackName } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import {
  EVIDENCE_LEVEL,
  STATUS_LABEL,
  targetLabel,
} from "@/lib/evidence-format";
import { getAdminMembers } from "@/lib/members-admin";
import { PROJECT_KIND, PROJECT_STATUS } from "@/lib/project-format";
import { getProjects } from "@/lib/projects";
import { getRoster } from "@/lib/roster";
import { topicLabel } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { dayKey, hhmm } from "@/lib/thai-date";

// ดาวน์โหลดข้อมูลของแล็บเป็นไฟล์ CSV สำหรับทำรายงาน เปิดใน Excel หรือ Google Sheets ได้
// เฉพาะกรรมการ ไฟล์สมาชิกมีรหัสนักศึกษา (กรรมการเห็นอยู่แล้วในหน้าจัดการสมาชิก) ไม่มีอีเมลและไม่มีเกรด
// /manage/export/members | sessions | evidence | projects
type Cell = string | number | null | undefined;
const KINDS = ["members", "sessions", "evidence", "projects"] as const;

function csv(rows: Cell[][]) {
  // ขึ้นต้นด้วย BOM เพื่อให้ Excel อ่านภาษาไทยถูก ช่องที่ขึ้นต้นด้วย = + - @ ใส่ ' นำหน้า กันโปรแกรมตารางตีความเป็นสูตร
  const cell = (v: Cell) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `﻿${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  // Mockup: บทบาทที่เห็นไม่ใช่บทบาทจริง และข้อมูลเป็นข้อมูลสมมติ จึงไม่ให้ดาวน์โหลด
  if (await sampleOn())
    return new Response("ออกจาก Mockup ก่อนดาวน์โหลดข้อมูล", { status: 403 });
  const member = await getMember();
  if (!member) return new Response("ต้องเข้าสู่ระบบก่อน", { status: 401 });
  if (!can(member.perms, "export"))
    return new Response("ดาวน์โหลดได้เฉพาะกรรมการ", { status: 403 });
  if (!(KINDS as readonly string[]).includes(kind))
    return new Response("ไม่มีไฟล์นี้", { status: 404 });

  const [{ members }, catalog] = await Promise.all([getRoster(), getCatalog()]);
  const nick = (slug: string | null) =>
    members.find((m) => m.id === slug)?.nick ?? slug ?? "";
  let rows: Cell[][] = [];

  if (kind === "members") {
    const { items } = await getAdminMembers();
    const idOf = new Map(items.map((m) => [m.slug, m]));
    const basics = basicsOf(catalog.skills);
    rows = [
      [
        "ชื่อเล่น",
        "ชั้นปี",
        "รหัสนักศึกษา",
        "บทบาท",
        "สายที่สนใจ",
        `พื้นฐานที่ทำได้ (จาก ${basics.length})`,
        ...catalog.skills.map((s) => s.name),
        "อยากเรียน",
      ],
      ...members.map((m) => {
        const a = idOf.get(m.id);
        return [
          m.nick,
          m.year,
          a?.studentId,
          // บทบาทจาก role (0023) และหัวหน้าสาย ไม่นับ role สมาชิกซึ่งทุกคนอยู่แล้ว
          [...(a?.roles ?? []), ...(a?.leadTracks.length ? ["หัวหน้าสาย"] : [])].join(" | ") ||
            "สมาชิก",
          m.track ? trackName(m.track) : "",
          basicsDone(catalog.skills, m),
          ...catalog.skills.map((s) =>
            Object.keys(m.skills).length ? LEVELS[level(m, s.id)] : "",
          ),
          m.want
            .map((id) => catalog.skills.find((s) => s.id === id)?.name ?? "")
            .filter(Boolean)
            .join(" | "),
        ];
      }),
    ];
  } else if (kind === "sessions") {
    const { items } = await getSessions();
    rows = [
      [
        "รอบสอน",
        "เรื่อง",
        "วันที่",
        "เวลาเริ่ม",
        "นาที",
        "สถานที่",
        "ผู้สอน",
        "สถานะ",
        "คนลงชื่อ",
        "มาเรียน",
      ],
      ...items.flatMap((s) => {
        const head = [
          s.title,
          topicLabel(catalog.skills, s.topic) ?? "",
          dayKey(s.startsAt),
          hhmm(s.startsAt),
          s.minutes,
          s.place,
          nick(s.host),
          s.status === "cancelled" ? "ยกเลิก" : "เปิด",
        ];
        return s.people.length
          ? s.people.map((p) => [
              ...head,
              nick(p.slug),
              p.attended ? "มา" : "ไม่ได้เช็กชื่อ",
            ])
          : [[...head, "", ""]];
      }),
    ];
  } else if (kind === "evidence") {
    const { items } = await getEvidence();
    rows = [
      [
        "สมาชิก",
        "เรื่อง",
        "ระดับที่ขอ",
        "ผล",
        "คนตรวจ",
        "ความเห็น",
        "วันที่ส่ง",
        "วันที่ตรวจ",
        "ลิงก์ รูป หรือวิธีตรวจ",
      ],
      ...items.map((e) => [
        nick(e.person),
        targetLabel(catalog, e.target),
        EVIDENCE_LEVEL[e.level],
        STATUS_LABEL[e.status],
        nick(e.reviewer),
        e.reviewNote,
        dayKey(e.createdAt),
        e.reviewedAt ? dayKey(e.reviewedAt) : "",
        // ไม่มีลิงก์ = ส่งเป็นรูป หรือตรวจต่อหน้า
        e.url || (e.kind === "inperson" ? "ตรวจต่อหน้า" : e.photos.join(" ")),
      ]),
    ];
  } else {
    const { items } = await getProjects();
    rows = [
      [
        "งาน",
        "ชนิด",
        "สถานะ",
        "ทำให้หรือจัดโดย",
        "หัวหน้างาน",
        "ทีม",
        "กำหนดส่ง",
        "สรุป",
      ],
      ...items.map((p) => [
        p.title,
        PROJECT_KIND[p.kind],
        PROJECT_STATUS[p.status],
        p.partner,
        nick(p.lead),
        p.people
          .map((x) => (x.role ? `${nick(x.slug)} (${x.role})` : nick(x.slug)))
          .join(" | "),
        p.due ?? "",
        p.summary,
      ]),
    ];
  }

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hwlab-${kind}-${dayKey(Date.now())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
