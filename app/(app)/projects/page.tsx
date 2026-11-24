import type { Metadata } from "next";
import { getProjects } from "@/lib/projects";
import { getRoster } from "@/lib/roster";
import { ProjectsClient } from "./projects-client";

export const metadata: Metadata = { title: "งานของแล็บ" };

// กระดานงานของแล็บ: งานที่รับทำ งานแข่ง กิจกรรม และงานภายใน แบ่งตามสถานะ
export default async function ProjectsPage() {
  const [{ items, now, error }, { meId }] = await Promise.all([
    getProjects(),
    getRoster(),
  ]);
  return (
    <ProjectsClient
      items={items}
      canPropose={Boolean(meId)}
      now={now}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0012_catalog_roles_calendar_projects.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
