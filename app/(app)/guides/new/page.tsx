import type { Metadata } from "next";
import { GuideForm } from "@/components/guide-form";
import { getMember, isCommittee } from "@/lib/auth";
import { ABOUT_RE, GUIDE_KIND, type GuideKind } from "@/lib/guide-format";
import { getProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "เขียนคู่มือ" };

// เขียนคู่มือใหม่ ลิงก์จากหน้าอื่นกำหนดเรื่องที่เกี่ยวข้องและชนิดตั้งต้นมาได้ (?about=project:3&kind=lesson)
export default async function NewGuidePage({
  searchParams,
}: {
  searchParams: Promise<{ about?: string; kind?: string }>;
}) {
  const [{ about, kind }, member, projects] = await Promise.all([
    searchParams,
    getMember(),
    getProjects(),
  ]);
  const committee = isCommittee(member);
  const startKind =
    kind && kind in GUIDE_KIND && (kind !== "handbook" || committee)
      ? (kind as GuideKind)
      : undefined;
  return (
    <GuideForm
      committee={committee}
      start={{
        kind: startKind,
        about: about && ABOUT_RE.test(about) ? about : undefined,
      }}
      projects={projects.items.map((p) => ({ id: p.id, title: p.title }))}
    />
  );
}
