import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { ABOUT_RE } from "@/lib/guide-format";
import { getGuides } from "@/lib/guides";
import { getProjects } from "@/lib/projects";
import { dateParts } from "@/lib/thai-date";
import { GuidesClient } from "./guides-client";

export const metadata: Metadata = { title: "คู่มือ" };

// คลังความรู้ของแล็บ: วิธีทำ บทเรียนจากงาน และคู่มือแล็บ (ตาราง guides ใน 0013)
export default async function GuidesPage({
  searchParams,
}: {
  searchParams: Promise<{ about?: string }>;
}) {
  const { about } = await searchParams;
  const [{ items, error }, projects] = await Promise.all([
    getGuides(),
    getProjects(),
  ]);
  return (
    <GuidesClient
      items={items}
      about={about && ABOUT_RE.test(about) ? about : null}
      projects={Object.fromEntries(projects.items.map((p) => [p.id, p.title]))}
      dates={Object.fromEntries(
        items.map((g) => [g.id, dateParts(g.updatedAt).short]),
      )}
      dbError={
        error
          ? notReady("0013_evidence_photos_guides.sql", isCommittee(await getMember()))
          : undefined
      }
    />
  );
}
