"use server";

import { getMember } from "@/lib/auth";
import { getEvents } from "@/lib/events";
import { GUIDE_KIND } from "@/lib/guide-format";
import { getGuides } from "@/lib/guides";
import { EVENT_KIND } from "@/lib/event-format";
import { PROJECT_STATUS } from "@/lib/project-format";
import { getProjects } from "@/lib/projects";
import { isUpcoming } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { dateParts } from "@/lib/thai-date";

// ของที่ช่องค้นหาต้องถามเซิร์ฟเวอร์: รอบสอน งาน ปฏิทิน และคู่มือ โหลดครั้งเดียวตอนเปิดช่องค้นหา
// (สมาชิก ทักษะ สาย และหน้า อยู่ในเบราว์เซอร์แล้ว)
export type SearchExtra = {
  group: string;
  label: string;
  sub: string;
  href: string;
};

export async function getSearchExtras(): Promise<SearchExtra[]> {
  const member = await getMember();
  if (!member) return [];
  const now = Date.now();
  const [sessions, projects, events, guides] = await Promise.all([
    getSessions(),
    getProjects(),
    getEvents(now - 864e5, now + 90 * 864e5),
    getGuides(),
  ]);
  const day = (iso: string) => dateParts(iso).short;
  return [
    ...sessions.items
      .filter((s) => s.status === "open" && isUpcoming(s, now))
      .map((s) => ({
        group: "รอบสอน",
        label: s.title,
        sub: day(s.startsAt),
        href: "/sessions",
      })),
    ...projects.items.map((p) => ({
      group: "งาน",
      label: p.title,
      sub: PROJECT_STATUS[p.status],
      href: `/projects/${p.id}`,
    })),
    ...events.items.map((e) => ({
      group: "ปฏิทิน",
      label: e.title,
      sub: `${EVENT_KIND[e.kind]} ${day(e.startsAt)}`,
      href: `/calendar?m=${e.startsAt.slice(0, 7)}`,
    })),
    ...guides.items.map((g) => ({
      group: "คู่มือ",
      label: g.title,
      sub: GUIDE_KIND[g.kind],
      href: `/guides/${g.id}`,
    })),
  ];
}
