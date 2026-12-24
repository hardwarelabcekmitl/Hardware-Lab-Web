import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { isMonth, monthGrid, monthOf, toCalItems } from "@/lib/calendar";
import { getEvents } from "@/lib/events";
import { getProjects } from "@/lib/projects";
import { getSessions } from "@/lib/sessions";
import { CalendarClient } from "./calendar-client";

export const metadata: Metadata = { title: "ปฏิทิน" };

type Props = { searchParams: Promise<{ m?: string }> };

// ปฏิทินแล็บรายเดือน: กิจกรรมที่กรรมการเพิ่ม รอบสอน และกำหนดส่งของงาน อยู่ในตารางเดียว
// /calendar?m=2026-12 เปิดเดือนที่ระบุ ไม่ระบุ = เดือนนี้ตามเวลาไทย
export default async function CalendarPage({ searchParams }: Props) {
  const { m } = await searchParams;
  const [member, sessions, projects] = await Promise.all([
    getMember(),
    getSessions(),
    getProjects(),
  ]);
  const month = isMonth(m) ? m : monthOf(sessions.now);
  const grid = monthGrid(month);
  const events = await getEvents(grid.from, grid.to);
  return (
    <CalendarClient
      month={month}
      now={sessions.now}
      items={toCalItems(events.items, sessions.items, projects.items)}
      committee={isCommittee(member)}
      dbError={
        events.error
          ? notReady("0012_catalog_roles_calendar_projects.sql", isCommittee(member))
          : undefined
      }
    />
  );
}
