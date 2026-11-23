import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { getPublicData } from "@/lib/public-data";

// หน้ารายละเอียดของผลงานหรือกิจกรรมหนึ่งรายการ เปิดดูได้โดยไม่ต้องล็อกอิน
// ข้อมูลมาจาก WORKS ใน lib/landing.ts เมื่อต่อ Supabase แล้วให้อ่านจากตารางกิจกรรมแทน
type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const { works } = await getPublicData();
  return works.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { works } = await getPublicData();
  return { title: works.find((w) => w.slug === slug)?.title ?? "ไม่พบหน้านี้" };
}

export default async function ActivityPage({ params }: Props) {
  const { slug } = await params;
  const { works, source } = await getPublicData();
  const work = works.find((w) => w.slug === slug);
  if (!work) notFound();

  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/#work">
          <Icon name="arrow" className="icon--flip" />
          ผลงานและกิจกรรม
        </Link>
        <header className="pub-detail__head">
          <p className="pub-meta">
            <span className="pub-pill">{work.tag}</span>
            {work.date ? <span className="pub-pill">{work.date}</span> : null}
            {work.client ? <span className="pub-pill">{work.client}</span> : null}
          </p>
          <h1>{work.title}</h1>
        </header>
        <Photo src={work.image} alt={`ภาพจาก ${work.title}`} hint="รูปปก 16:9" shape="wide" sizes="(min-width: 80rem) 75rem, 100vw" priority />
        {work.detail ? (
          <p className="pub-text">
            <Thai>{work.detail}</Thai>
          </p>
        ) : <p className="pub-note">ยังไม่มีรายละเอียด</p>}
        {work.gallery?.length ? (
          <ul className="pub-gallery">
            {work.gallery.map((src) => (
              <li key={src}>
                <Photo src={src} alt={`ภาพจาก ${work.title}`} hint="รูป 16:10" shape="land" sizes="(min-width: 48rem) 24rem, 100vw" />
              </li>
            ))}
          </ul>
        ) : null}
      </article>
    </PubShell>
  );
}
