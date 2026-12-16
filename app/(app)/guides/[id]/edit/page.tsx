import type { Metadata } from "next";
import Link from "next/link";
import { GuideForm } from "@/components/guide-form";
import { getMember, isCommittee } from "@/lib/auth";
import { getGuide } from "@/lib/guides";
import { getProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "แก้ไขคู่มือ" };

// แก้คู่มือ ผู้เขียนกับกรรมการแก้ได้ (ฐานข้อมูลตรวจอีกชั้น)
export default async function EditGuidePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [guide, member, projects] = await Promise.all([
    getGuide(Number(id)),
    getMember(),
    getProjects(),
  ]);
  const committee = isCommittee(member);
  if (!guide || !(committee || guide.author === member?.personId)) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>{guide ? "แก้ไขคู่มือนี้ไม่ได้" : "ไม่พบคู่มือนี้"}</h3>
          <p>
            {guide
              ? "แก้ไขได้เฉพาะผู้เขียนหรือกรรมการ ถ้าพบจุดที่ควรแก้ แจ้งในห้องคุยของคู่มือได้"
              : "คู่มืออาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง"}
          </p>
          <Link
            className="btn"
            href={guide ? `/guides/${guide.id}` : "/guides"}
          >
            {guide ? "กลับไปหน้าคู่มือ" : "กลับไปรายการคู่มือ"}
          </Link>
        </div>
      </section>
    );
  }
  return (
    <GuideForm
      guide={guide}
      committee={committee}
      projects={projects.items.map((p) => ({ id: p.id, title: p.title }))}
    />
  );
}
