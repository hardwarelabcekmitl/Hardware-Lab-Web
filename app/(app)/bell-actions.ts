"use server";

import { canReview, getMember, isCommittee } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { getEvidence } from "@/lib/evidence";
import { getInbox, type InboxItem } from "@/lib/inbox";
import { getLoanInbox } from "@/lib/inventory";
import { ANNOUNCE, getNotes } from "@/lib/notes";
import { getProjects } from "@/lib/projects";
import { getRoster } from "@/lib/roster";
import { getSessions } from "@/lib/sessions";
import { getReportInbox } from "@/lib/reports";

// รายการของกระดิ่งแจ้งเตือนบนแถบบน: ชุดเดียวกับ "รายการของฉัน" ในหน้าแรก บวกประกาศใหม่ของกรรมการ
// อ่านอย่างเดียว ไม่มีตารางแจ้งเตือนแยก สถานะ "เห็นแล้ว" เก็บในเบราว์เซอร์ของแต่ละเครื่อง (components/bell.tsx)
const ANNOUNCE_DAYS = 14;

export async function getBell(): Promise<InboxItem[]> {
  const member = await getMember();
  if (!member) return [];
  const [
    { meId, members },
    { items, now },
    evidence,
    catalog,
    projects,
    announce,
  ] = await Promise.all([
    getRoster(),
    getSessions(),
    getEvidence(),
    getCatalog(),
    getProjects(),
    getNotes(ANNOUNCE),
  ]);
  const inbox = await getInbox({
    meId,
    userId: member.userId,
    canReview: (target) => canReview(member, target),
    sessions: items,
    evidence: evidence.items,
    now,
    catalog,
    projects: projects.items,
    loans: [
      ...(await getLoanInbox({
      meId,
      roomAccess: member.roomAccess,
      committee: isCommittee(member),
      memberIds: members.map((m) => m.id),
    })),
      ...(await getReportInbox({ meId, committee: isCommittee(member), now })),
    ],
  });
  const since = new Date(now - ANNOUNCE_DAYS * 864e5).toISOString();
  const news: InboxItem[] = announce
    .filter(
      (n) =>
        n.parent_id === null &&
        n.author !== member.userId &&
        n.created_at >= since,
    )
    .reverse()
    .slice(0, 5)
    .map((n) => ({
      key: `n${n.id}`,
      icon: "chat",
      text: `ประกาศจาก ${n.author_nick || "กรรมการ"}`,
      sub: n.body.length > 90 ? `${n.body.slice(0, 90)}...` : n.body,
      href: "/home",
    }));
  return [...news, ...inbox];
}
