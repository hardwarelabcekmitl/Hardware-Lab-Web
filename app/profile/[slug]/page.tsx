import type { Metadata } from "next";
import { PhotoZoom } from "@/components/photo-zoom";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { ProfileBody, ProfileLinks } from "@/components/profile-view";
import { PubShell } from "@/components/pub-shell";
import { initial } from "@/lib/derive";
import { LAB_NAME, yearLabel } from "@/lib/landing";
import { EMPTY_PROFILE, hasProfile } from "@/lib/profiles";
import { getCatalog } from "@/lib/catalog-server";
import { EVIDENCE_LEVEL, targetLabel } from "@/lib/evidence-format";
import { getPublicData } from "@/lib/public-data";

// โปรไฟล์สาธารณะของสมาชิกหนึ่งคน เปิดดูได้โดยไม่ต้องล็อกอิน
// รูป ชื่อเล่น ชั้นปี มาจากตาราง people ส่วนหัวข้อ เกี่ยวกับ ถนัด ผลงาน ช่องทางติดต่อ มาจากตาราง profiles ที่เจ้าของเขียนเอง
// เจ้าของแก้ได้ที่หน้าหลังล็อกอิน /members/[id] ปุ่มแก้ไขโปรไฟล์
// ทักษะที่กรรมการรับรองแสดงแค่ชื่อเรื่องกับระดับ (เจ้าของปิดได้) ระดับที่บอกเอง เกรด และลิงก์ผลงานที่ส่งตรวจไม่แสดงที่นี่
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
  if (!person) return { title: "ไม่พบหน้านี้" };
  return {
    title: person.nick,
    description: person.profile?.headline || undefined,
    // ยังไม่มีบันทึกความยินยอมของสมาชิก จึงไม่ให้ขึ้นในผลค้นหา คนที่มีลิงก์ยังเปิดได้
    robots: { index: false },
  };
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const { people, source } = await getPublicData();
  const person = people.find((m) => m.slug === slug);
  if (!person) {
    // ชื่อโปรไฟล์เดิม (slug ก่อน 0015) ส่งต่อไปที่ชื่อปัจจุบัน ลิงก์ที่แชร์ไปแล้วจึงยังใช้ได้หลังเจ้าของเปลี่ยนชื่อ
    const moved = people.find((m) => m.legacySlug === slug);
    if (moved) permanentRedirect(`/profile/${moved.slug}`);
    notFound();
  }
  const profile = person.profile ?? EMPTY_PROFILE;
  const catalog = await getCatalog();
  // เรียงตามชื่อ ให้ลำดับคงที่
  const certified = [...(person.certified ?? [])].sort((a, b) =>
    targetLabel(catalog, a.target).localeCompare(
      targetLabel(catalog, b.target),
      "th",
    ),
  );

  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/#people">
          <Icon name="arrow" className="icon--flip" />
          สมาชิก
        </Link>
        <div className="pub-profile">
          {person.image ? (
            <PhotoZoom src={person.image} label={`รูปของ${person.nick}`} block>
              <Photo
                src={person.image}
                alt={`รูปของ ${person.nick}`}
                hint="รูปรายคน 3:4"
                shape="tall"
                sizes="(min-width: 48rem) 22rem, 100vw"
                priority
              />
            </PhotoZoom>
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
            {person.fullName ? (
              <p className="pub-profile__realname">{person.fullName}</p>
            ) : null}
            {profile.headline ? (
              <p className="pub-profile__headline">{profile.headline}</p>
            ) : null}
            {hasProfile(profile) ? (
              <ProfileLinks profile={profile} />
            ) : (
              <p className="pub-note">ยังไม่มีข้อมูลโปรไฟล์</p>
            )}
          </div>
        </div>
        <ProfileBody profile={profile} level={2} />
        {certified.length ? (
          <section className="cv cv--certified">
            <div className="cv__block">
              <h2 className="cv__h">ทักษะที่กรรมการแล็บรับรอง</h2>
              <ul className="cv__certs">
                {certified.map((c) => (
                  <li key={c.target} className="cv__cert">
                    <Icon name="check" className="icon--sm" />
                    <span>{targetLabel(catalog, c.target)}</span>
                    <span className="cv__cert-level">
                      {EVIDENCE_LEVEL[c.level]}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="cv__fine">
                กรรมการหรือหัวหน้าสายรับรองจากผลงานที่สมาชิกส่งตรวจ
              </p>
            </div>
          </section>
        ) : null}
      </article>
    </PubShell>
  );
}
