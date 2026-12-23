import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { JumpPills, Photo, PhotoCard, Scroller } from "@/components/landing";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { Stub } from "@/components/ui";
import { initial } from "@/lib/derive";
import { getPublicData } from "@/lib/public-data";
import { SITE } from "@/lib/site";
import {
  CONTACT,
  HERO,
  PARTNERS,
  PEOPLE_LEDE,
  SERVICES,
  SHOW_SAMPLE_FRAMES,
  STATS,
  YEARS,
  labTag,
  sortPeople,
  yearLabel,
  type Award,
  type Partner,
  type Service,
  type Work,
} from "@/lib/landing";

// หน้าของแล็บสำหรับคนนอก เปิดดูได้โดยไม่ต้องล็อกอิน ไม่ใช่หน้าอธิบายระบบสมาชิก
// กิจกรรมและสมาชิกอ่านจาก Supabase ผ่าน lib/public-data.ts (ถ้ายังไม่ได้ต่อจะใช้ lib/landing.ts) ข้อความอื่นแก้ที่ lib/landing.ts หน้าตาอยู่ที่ app/styles/landing.css (พื้นเข้ม ใช้เฉพาะหน้าสาธารณะ)
// ส่วนไหนยังไม่มีข้อมูลจะถูกซ่อน เปิด SHOW_SAMPLE_FRAMES ใน lib/landing.ts เพื่อดูกรอบตัวอย่างของทุกส่วน

// กรอบตัวอย่างที่แสดงเมื่อเปิด SHOW_SAMPLE_FRAMES และยังไม่มีข้อมูลจริง
const WORK_SLOTS: Work[] = Array.from({ length: 5 }, (_, i) => ({
  slug: `sample-${i}`,
  title: "ชื่อผลงาน",
  tag: "ประเภท ปี",
  client: "ทำให้ใคร",
}));
const SERVICE_SLOTS: Service[] = Array.from({ length: 4 }, () => ({
  title: "งานที่รับทำ",
  detail: "อธิบายหนึ่งถึงสองบรรทัดว่าแล็บทำอะไรให้ได้",
}));
const PARTNER_SLOTS: Partner[] = Array.from({ length: 6 }, () => ({
  name: "",
}));
const AWARD_SLOTS: Award[] = Array.from({ length: 4 }, () => ({
  title: "ชื่อรางวัล",
  event: "รายการแข่งขัน ปี",
  detail: "ชื่อทีมและชื่อผลงาน",
}));

// หมายเหตุสำหรับคนทำเว็บ แสดงเฉพาะตอนเปิดกรอบตัวอย่าง
function Note({ children }: { children: ReactNode }) {
  return SHOW_SAMPLE_FRAMES ? <Stub>{children}</Stub> : null;
}

export const metadata: Metadata = {
  // หน้าแรกต้องระบุเอง เพราะ "./" ใน layout กลายเป็น /index เมื่ออยู่บน Vercel
  alternates: { canonical: "/" },
  title: { absolute: "Hardware Laboratory KMITL | วิศวกรรมคอมพิวเตอร์ สจล." },
  description:
    "Hardware Laboratory (HW LAB) ภาควิชาวิศวกรรมคอมพิวเตอร์ สจล. (KMITL) ผลงาน กิจกรรม และสมาชิก",
};

// ข้อมูลของแล็บให้ Google อ่าน (schema.org) ไม่แสดงบนหน้า
const JSON_LD = JSON.stringify([
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Hardware Laboratory KMITL",
    alternateName: "HW LAB",
    url: `${SITE}/`,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Hardware Laboratory KMITL",
    alternateName: "HW LAB",
    url: `${SITE}/`,
    logo: `${SITE}/hwlab-logo.png`,
    address: CONTACT.address,
    sameAs: CONTACT.links.map((l) => l.href).filter((h) => h.startsWith("https:")),
  },
]);

// สร้างหน้าใหม่จากฐานข้อมูลอย่างมากทุก 5 นาที
export const revalidate = 300;

export default async function LandingPage() {
  const {
    works: allWorks,
    awards: allAwards,
    people: allPeople,
    source,
  } = await getPublicData();
  const sample = SHOW_SAMPLE_FRAMES;
  const works = allWorks.length ? allWorks : sample ? WORK_SLOTS : [];
  const services = SERVICES.length ? SERVICES : sample ? SERVICE_SLOTS : [];
  const partners = PARTNERS.length ? PARTNERS : sample ? PARTNER_SLOTS : [];
  const awards = allAwards.length ? allAwards : sample ? AWARD_SLOTS : [];
  // ตัวเลขแสดงเมื่อเป็นของจริงครบ 3 ช่องขึ้นไป แถวที่มีขีดปนอยู่ดูไม่เสร็จ
  const stats = sample ? STATS : STATS.filter((s) => s.value !== "—");
  const showStats = sample || stats.length >= 3;
  // มีไม่กี่รายการก็ไม่ต้องเลื่อน แสดงเป็นการ์ดแนวนอนเต็มแถวแทน
  const fewWorks = works.length <= 3;

  return (
    <PubShell source={source}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON_LD }}
      />
      <section className="pub-wrap pub-hero">
        <h1>
          <span className="pub-accent">{HERO.titleAccent}</span>{" "}
          <Thai>{HERO.title}</Thai>
        </h1>
        <div>
          <p className="pub-lede">
            <Thai>{HERO.lede}</Thai>
          </p>
          <div className="pub-actions">
            {works.length ? (
              <a className="btn btn--primary" href="#work">
                ดูผลงาน
              </a>
            ) : null}
            <a
              className={works.length ? "btn" : "btn btn--primary"}
              href="#contact"
            >
              ติดต่อแล็บ
            </a>
          </div>
        </div>
      </section>

      <div className="pub-wrap">
        <div className="pub-stage">
          <Photo
            src={HERO.image}
            alt="ห้องแล็บระหว่างกิจกรรม Hardware Training"
            hint="รูปแล็บหรือรูปรวม 16:9"
            shape="wide"
            sizes="(min-width: 60rem) 52rem, 100vw"
            priority
          />
          <div className="pub-stage__side">
            <Photo
              src={HERO.sideImage}
              alt="เครื่องมือบัดกรีบนโต๊ะในแล็บ"
              hint="รูปแนวตั้ง 3:4"
              shape="fill"
              sizes="22rem"
              priority
            />
          </div>
        </div>
        {showStats ? (
          <ul className="pub-stats">
            {stats.map((s) => (
              <li key={s.label} className="glass pub-stat">
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <Note>หัวเรื่อง คำแนะนำแล็บ และตัวเลขเป็นร่าง รอ Pentor ยืนยัน</Note>
      </div>

      {partners.length ? (
        <section
          className="pub-wrap pub-sec pub-sec--center"
          id="partners"
          aria-labelledby="partners-h"
        >
          <h2 id="partners-h">เคยร่วมงานกับ</h2>
          <ul className="partners">
            {partners.map((p, i) =>
              p.logo ? (
                <li key={i} className="partner">
                  <span className="partner__logo">
                    <Image src={p.logo} alt={p.name} fill sizes="12rem" />
                  </span>
                </li>
              ) : p.name ? (
                <li key={i} className="partner partner--name">
                  {p.name}
                </li>
              ) : (
                <li
                  key={i}
                  className="partner partner--empty"
                  role="img"
                  aria-label="ยังไม่มีโลโก้"
                >
                  <Icon name="image" />
                  <span>โลโก้หน่วยงาน</span>
                </li>
              ),
            )}
          </ul>
          {PARTNERS.length === 0 && (
            <Note>
              ยังไม่มีรายชื่อหน่วยงานจริง กรอบด้านบนเป็นตัวอย่าง ใส่ได้ที่ lib/landing.ts
              เมื่อได้รับอนุญาตให้ใช้ชื่อและโลโก้
            </Note>
          )}
        </section>
      ) : null}

      {works.length ? (
        <section
          className="pub-wrap pub-sec"
          id="work"
          aria-labelledby="work-h"
        >
          <Scroller
            title={<h2 id="work-h">ผลงานและกิจกรรม</h2>}
            label="ผลงานและกิจกรรมของแล็บ"
            few={fewWorks}
          >
            {works.map((w) => (
              <li key={w.slug}>
                <PhotoCard
                  href={allWorks.length ? `/activities/${w.slug}` : undefined}
                  tags={[w.tag]}
                  title={w.title}
                  sub={w.client}
                  src={w.image}
                  hint={fewWorks ? "รูปผลงาน 16:10" : "รูปผลงาน 3:4"}
                  shape={fewWorks ? "land" : "tall"}
                  sizes={fewWorks ? "(min-width: 40rem) 40rem, 72vw" : "17rem"}
                />
              </li>
            ))}
          </Scroller>
          {allWorks.length === 0 && (
            <Note>
              ยังไม่มีผลงานจริง กรอบด้านบนเป็นตัวอย่าง ใส่ผลงานและชื่อหน่วยงานที่ทำให้ได้ที่
              lib/landing.ts
            </Note>
          )}
        </section>
      ) : null}

      {services.length ? (
        <section
          className="pub-wrap pub-sec pub-sec--center"
          id="services"
          aria-labelledby="services-h"
        >
          <h2 id="services-h">รับทำงานอะไรได้บ้าง</h2>
          <ul className="pub-cols">
            {services.map((s, i) => (
              <li key={i}>
                <Icon name={s.icon ?? "chip"} />
                <h3>{s.title}</h3>
                <p>
                  <Thai>{s.detail}</Thai>
                </p>
              </li>
            ))}
          </ul>
          {SERVICES.length === 0 && (
            <Note>
              ยังไม่มีรายการงานที่รับจริง กรอบด้านบนเป็นตัวอย่าง รอ Pentor
              และกรรมการแล็บกำหนด แล้วใส่ที่ lib/landing.ts
            </Note>
          )}
        </section>
      ) : null}

      {awards.length ? (
        <section
          className="pub-wrap pub-sec"
          id="fame"
          aria-labelledby="fame-h"
        >
          <h2 id="fame-h">Hall of Fame</h2>
          <ul className="fame-list">
            {awards.map((a, i) => {
              const body = (
                <>
                  <Photo
                    src={a.image}
                    alt={a.title}
                    hint="รูป 1:1"
                    shape="fill"
                    sizes="11rem"
                  />
                  <div className="fame__body">
                    <p className="fame__event">{a.event}</p>
                    <h3>{a.title}</h3>
                    <p className="fame__detail">{a.detail}</p>
                  </div>
                </>
              );
              return (
                <li key={a.slug ?? i}>
                  {a.slug ? (
                    <Link
                      className="glass fame fame--link"
                      href={`/activities/${a.slug}`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="glass fame">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {allAwards.length === 0 && (
            <Note>
              ยังไม่มีรางวัลจริง กรอบด้านบนเป็นตัวอย่าง กรรมการเพิ่มได้ที่หน้าจัดการแล็บ
              โพสต์ชนิดรางวัล
            </Note>
          )}
        </section>
      ) : null}

      {allPeople.length ? (
        <section
          className="pub-wrap pub-sec"
          id="people"
          aria-labelledby="people-h"
        >
          <Scroller
            title={<h2 id="people-h">สมาชิก</h2>}
            label="สมาชิก"
            rowClass="pub-row--people"
            rowId="people-row"
            lead={
              <div className="pub-lead">
                <p className="pub-lede">
                  <Thai>{PEOPLE_LEDE}</Thai>
                </p>
              </div>
            }
            tools={
              <JumpPills
                rowId="people-row"
                items={YEARS.filter((y) =>
                  allPeople.some((m) => m.year === y),
                ).map((y) => ({ key: String(y), label: yearLabel(y) }))}
              />
            }
          >
            {YEARS.flatMap((y) =>
              sortPeople(allPeople.filter((m) => m.year === y)).map((m, i) => (
                <li key={m.slug} data-jump={i === 0 ? String(y) : undefined}>
                  <PhotoCard
                    href={`/profile/${m.slug}`}
                    tags={[yearLabel(m.year), labTag(m.labs)].filter(
                      (t): t is string => t !== null,
                    )}
                    title={m.nick}
                    sub={m.profile?.headline || undefined}
                    src={m.image}
                    initial={initial(m.nick)}
                    hint="รูปรายคน 3:4"
                    shape="tall"
                    sizes="15rem"
                  />
                </li>
              )),
            )}
          </Scroller>
        </section>
      ) : null}

      <section
        className="pub-wrap pub-sec"
        id="contact"
        aria-labelledby="contact-h"
      >
        <div className="glass pub-join">
          <div className="pub-join__logo">
            <Image
              src="/hwlab-logo.png"
              alt="โลโก้ HW LAB"
              width={100}
              height={100}
            />
          </div>
          <div className="pub-join__body">
            <h2 id="contact-h" className="pub-accent">
              ติดต่อแล็บ
            </h2>
            {CONTACT.lede ? (
              <p className="pub-lede">
                <Thai>{CONTACT.lede}</Thai>
              </p>
            ) : null}
            <div className="pub-actions">
              {CONTACT.links.map((l) => (
                <a
                  key={l.href}
                  className="btn"
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  aria-label={
                    l.icon === "instagram"
                      ? `Instagram ${l.label}`
                      : l.icon === "mail"
                        ? `อีเมล ${l.label}`
                        : undefined
                  }
                >
                  <Icon name={l.icon} />
                  {l.label}
                </a>
              ))}
            </div>
            {CONTACT.address ? (
              <p className="pub-addr">
                <Icon name="pin" className="icon--sm" />
                <span>
                  <Thai>{CONTACT.address}</Thai>
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </PubShell>
  );
}
