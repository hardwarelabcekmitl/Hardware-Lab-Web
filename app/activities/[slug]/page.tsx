import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Gallery } from "@/components/gallery";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { getPublicData } from "@/lib/public-data";

// หน้ารายละเอียดของโพสต์หนึ่งรายการ (กิจกรรม ผลงาน หรือรางวัล) เปิดดูได้โดยไม่ต้องล็อกอิน
// ข้อมูลมาจากตาราง activities ผ่าน lib/public-data.ts กรรมการสร้างและแก้ได้ที่ /manage/posts
type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const { posts } = await getPublicData();
  return posts.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { posts } = await getPublicData();
  const work = posts.find((w) => w.slug === slug);
  if (!work) return { title: "ไม่พบหน้านี้" };
  return {
    title: work.title,
    description:
      work.detail?.replace(/\s+/g, " ").trim().slice(0, 160) ||
      `${work.title} โดย Hardware Laboratory สจล.`,
  };
}

export default async function ActivityPage({ params }: Props) {
  const { slug } = await params;
  const { posts, source } = await getPublicData();
  const work = posts.find((w) => w.slug === slug);
  if (!work) notFound();
  const isAward = work.kind === "award";
  // รูปปกเป็นรูปแรก ตามด้วยรูปเพิ่ม
  const images = [work.image, ...(work.gallery ?? [])].filter(
    (u): u is string => Boolean(u),
  );
  // ย่อหน้าตามบรรทัดว่างที่กรรมการเว้นไว้
  const paragraphs = (work.detail ?? "")
    .split(/\n\s*\n/)
    .map((t) => t.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href={isAward ? "/#fame" : "/#work"}>
          <Icon name="arrow" className="icon--flip" />
          {isAward ? "Hall of Fame" : "ผลงานและกิจกรรม"}
        </Link>
        <header className="pub-detail__head">
          <p className="pub-meta">
            <span className="pub-pill">{work.tag}</span>
            {work.event ? <span className="pub-pill">{work.event}</span> : null}
            {work.date ? <span className="pub-pill">{work.date}</span> : null}
            {work.client ? (
              <span className="pub-pill">{work.client}</span>
            ) : null}
          </p>
          <h1>{work.title}</h1>
        </header>
        <Gallery images={images} title={work.title} />
        {paragraphs.length ? (
          <div className="pub-text">
            {paragraphs.map((t, i) => (
              <p key={i}>
                <Thai>{t}</Thai>
              </p>
            ))}
          </div>
        ) : null}
      </article>
    </PubShell>
  );
}
