import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { ProfileBody, ProfileLinks } from "@/components/profile-view";
import { PubShell } from "@/components/pub-shell";
import { initial } from "@/lib/derive";
import { LAB_NAME, yearLabel } from "@/lib/landing";
import { EMPTY_PROFILE, hasProfile } from "@/lib/profiles";
import { getPublicData } from "@/lib/public-data";

// โปรไฟล์สาธารณะของสมาชิกหนึ่งคน เปิดดูได้โดยไม่ต้องล็อกอิน
// รูป ชื่อเล่น ชั้นปี มาจากตาราง people ส่วนหัวข้อ เกี่ยวกับ ถนัด ผลงาน ช่องทางติดต่อ มาจากตาราง profiles ที่เจ้าของเขียนเอง
// เจ้าของแก้ได้ที่หน้าหลังล็อกอิน /members/[id] ปุ่มแก้ไขโปรไฟล์ ระดับทักษะและเกรดไม่แสดงที่นี่
type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const { people } = await getPublicData();
  return people.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { people } = await getPublicData();
  const person = people.find((m) => m.slug === slug);
  if (!person) return { title: "ไม่เจอหน้านี้" };
  return {
    title: person.nick,
    description: person.profile?.headline || undefined,
  };
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const { people, source } = await getPublicData();
  const person = people.find((m) => m.slug === slug);
  if (!person) notFound();
  const profile = person.profile ?? EMPTY_PROFILE;

  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/#people">
          <Icon name="arrow" className="icon--flip" />
          สมาชิก
        </Link>
        <div className="pub-profile">
          {person.image ? (
            <Photo
              src={person.image}
              alt={`รูปของ ${person.nick}`}
              hint="รูปรายคน 3:4"
              shape="tall"
              sizes="(min-width: 48rem) 22rem, 100vw"
              priority
            />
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
            {profile.headline ? (
              <p className="pub-profile__headline">{profile.headline}</p>
            ) : null}
            {hasProfile(profile) ? (
              <ProfileLinks profile={profile} />
            ) : (
              <p className="pub-note">เจ้าตัวยังไม่ได้เพิ่มข้อมูล</p>
            )}
          </div>
        </div>
        <ProfileBody profile={profile} level={2} />
      </article>
    </PubShell>
  );
}
