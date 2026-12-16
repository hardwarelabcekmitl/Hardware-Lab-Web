import type { Metadata } from "next";
import Link from "next/link";
import { getMember, isCommittee } from "@/lib/auth";
import { getGuides } from "@/lib/guides";
import { getNotes } from "@/lib/notes";
import { getProject } from "@/lib/projects";
import { ProjectView } from "./project-view";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: (await getProject(Number(id))).project?.title ?? "ไม่พบงานนี้",
  };
}

// งานหนึ่งงาน: รายละเอียด ทีม ลิงก์ และห้องคุยของงาน
export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const pid = Number(id);
  const { project, now } = await getProject(Number.isInteger(pid) ? pid : -1);
  if (!project) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบงานนี้</h3>
          <p>งานอาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
          <Link className="btn" href="/projects">
            กลับไปหน้างาน
          </Link>
        </div>
      </section>
    );
  }
  const [member, notes, guides] = await Promise.all([
    getMember(),
    getNotes(`project:${project.id}`),
    getGuides(),
  ]);
  return (
    <ProjectView
      project={project}
      // getNotes ค้นด้วยคำขึ้นต้น งานเลข 1 จึงได้ของงานเลข 10 มาด้วย กรองให้ตรง
      notes={notes.filter((n) => n.target === `project:${project.id}`)}
      viewer={{
        userId: member?.userId ?? "",
        committee: isCommittee(member),
      }}
      now={now}
      lessons={guides.items
        .filter((g) => g.about === `project:${project.id}`)
        .map((g) => ({ id: g.id, title: g.title }))}
    />
  );
}
