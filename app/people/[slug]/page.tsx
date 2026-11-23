import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { PubShell } from "@/components/pub-shell";
import { initial } from "@/lib/derive";
import { LAB_NAME, yearLabel } from "@/lib/landing";
import { getPublicData } from "@/lib/public-data";

// โปรไฟล์สาธารณะของสมาชิกหนึ่งคน เปิดดูได้โดยไม่ต้องล็อกอิน
// ตอนนี้มีแค่รูป ชื่อเล่น และชั้นปีจาก PEOPLE ใน lib/landing.ts
// เมื่อต่อ Supabase แล้ว หน้านี้จะแสดงเฉพาะข้อมูลที่เจ้าของโปรไฟล์เลือกเปิดเผย (สาย ทักษะที่สอนได้ ผลงาน ช่องทางติดต่อ)
// โปรไฟล์เต็มที่แก้ไขได้อยู่หลังล็อกอินที่ /members/[id]
type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const { people } = await getPublicData();
  return people.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { people } = await getPublicData();
  return { title: people.find((m) => m.slug === slug)?.nick ?? "ไม่พบหน้านี้" };
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const { people, source } = await getPublicData();
  const person = people.find((m) => m.slug === slug);
  if (!person) notFound();

  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/#people">
          <Icon name="arrow" className="icon--flip" />
          สมาชิก
        </Link>
        <div className="pub-profile">
          {person.image ? (
            <Photo src={person.image} alt={`รูปของ ${person.nick}`} hint="รูปรายคน 3:4" shape="tall" sizes="(min-width: 48rem) 22rem, 100vw" priority />
          ) : (
            <div className="shot shot--tall shot--initial" aria-hidden="true">
              {initial(person.nick)}
            </div>
          )}
          <div>
            <p className="pub-meta">
              <span className="pub-pill">{yearLabel(person.year)}</span>
              {person.labs.map((l) => (
                <span key={l} className="pub-pill">
                  {LAB_NAME[l]}
                </span>
              ))}
            </p>
            <h1>{person.nick}</h1>
            <p className="pub-note">เจ้าตัวยังไม่ได้เพิ่มข้อมูล</p>
          </div>
        </div>
      </article>
    </PubShell>
  );
}
