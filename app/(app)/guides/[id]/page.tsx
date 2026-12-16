import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { NotesThread } from "@/components/notes-thread";
import { RichText } from "@/components/rich-text";
import { CardHead } from "@/components/ui";
import { getMember, isCommittee } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { GUIDE_KIND, aboutHref, aboutLabel } from "@/lib/guide-format";
import { getGuide } from "@/lib/guides";
import { getNotes } from "@/lib/notes";
import { getProjects } from "@/lib/projects";
import { getRoster } from "@/lib/roster";
import { dateParts } from "@/lib/thai-date";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getGuide(Number(id)))?.title ?? "ไม่พบคู่มือนี้" };
}

// คู่มือหนึ่งเรื่อง: เนื้อหา เรื่องที่เกี่ยวข้อง และห้องคุยไว้แจ้งจุดที่ควรแก้
export default async function GuidePage({ params }: Props) {
  const { id } = await params;
  const guide = await getGuide(Number(id));
  if (!guide) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบคู่มือนี้</h3>
          <p>คู่มืออาจถูกลบไปแล้ว หรือเป็นคู่มือที่เห็นได้เฉพาะกรรมการ</p>
          <Link className="btn" href="/guides">
            กลับไปรายการคู่มือ
          </Link>
        </div>
      </section>
    );
  }
  const [member, catalog, projects, { members }, notes] = await Promise.all([
    getMember(),
    getCatalog(),
    getProjects(),
    getRoster(),
    getNotes(`guide:${guide.id}`),
  ]);
  const committee = isCommittee(member);
  const canEdit = committee || guide.author === member?.personId;
  const nick = (slug: string | null) =>
    slug ? members.find((m) => m.id === slug)?.nick : undefined;
  const titles = Object.fromEntries(projects.items.map((p) => [p.id, p.title]));
  const edited =
    guide.updatedBy && guide.updatedBy !== guide.author
      ? nick(guide.updatedBy)
      : undefined;

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <p className="hint">
              <Link href="/guides">คู่มือ</Link>
            </p>
            <h1>{guide.title}</h1>
            {guide.summary ? <p className="lede">{guide.summary}</p> : null}
            <div className="chips">
              <span className="chip">{GUIDE_KIND[guide.kind]}</span>
              {guide.audience === "committee" ? (
                <span className="chip">เฉพาะกรรมการ</span>
              ) : null}
              {guide.about ? (
                <Link className="chip chip--link" href={aboutHref(guide.about)}>
                  {aboutLabel(catalog, guide.about, titles)}
                </Link>
              ) : null}
            </div>
            <p className="hint">
              {nick(guide.author) ? `เขียนโดย ${nick(guide.author)} ` : ""}
              แก้ล่าสุด {dateParts(guide.updatedAt).full}
              {edited ? ` โดย ${edited}` : ""}
            </p>
          </div>
        </div>
        {canEdit ? (
          <Link className="btn" href={`/guides/${guide.id}/edit`}>
            <Icon name="pencil" />
            แก้ไข
          </Link>
        ) : null}
      </section>

      <section className="card">
        <RichText text={guide.body} />
      </section>

      <section className="card" aria-labelledby="guide-chat">
        <CardHead title="ห้องคุยของคู่มือนี้" id="guide-chat" />
        <NotesThread
          target={`guide:${guide.id}`}
          // getNotes ค้นด้วยคำขึ้นต้น คู่มือเลข 1 จึงได้ของเลข 10 มาด้วย กรองให้ตรง
          notes={notes.filter((n) => n.target === `guide:${guide.id}`)}
          viewer={{ userId: member?.userId ?? "", committee }}
          channel={guide.title}
          intro="แจ้งขั้นตอนที่ใช้ไม่ได้แล้ว ถามส่วนที่ไม่เข้าใจ หรือเสริมสิ่งที่พบเพิ่ม ผู้เขียนจะได้ปรับคู่มือ"
        />
      </section>
    </div>
  );
}
