import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { PageMotion } from "@/components/page-motion";
import { PeopleView } from "@/components/people-view";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { Stub } from "@/components/ui";
import { initial } from "@/lib/derive";
import { getPublicData } from "@/lib/public-data";
import { SITE } from "@/lib/site";
import {
  CONTACT,
  ABOUT,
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
// กิจกรรมและสมาชิกอ่านจาก Supabase ผ่าน lib/public-data.ts (ถ้ายังไม่ได้ต่อจะใช้ lib/landing.ts) ข้อความอื่นแก้ที่ lib/landing.ts หน้าตาอยู่ที่ app/styles/landing.css (ใช้เฉพาะหน้าสาธารณะ)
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
  title: {
    absolute: "Hardware Lab CE KMITL | ห้องปฏิบัติการและวิจัยฮาร์ดแวร์ สจล.",
  },
  description:
    "ห้องปฏิบัติการและวิจัยฮาร์ดแวร์ (Hardware Lab) ภาควิชาวิศวกรรมคอมพิวเตอร์ CE KMITL สจล. พื้นที่เรียนรู้และทำโครงงานฮาร์ดแวร์ของนักศึกษา",
};

// ข้อมูลของแล็บให้ Google อ่าน (schema.org) ไม่แสดงบนหน้า
const ALT_NAMES = [
  "HW Lab",
  "Hardware Lab",
  "Hardware Lab CE KMITL",
  "ห้องปฏิบัติการและวิจัยฮาร์ดแวร์",
];
const JSON_LD = JSON.stringify([
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Hardware Laboratory KMITL",
    alternateName: ALT_NAMES,
    url: `${SITE}/`,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Hardware Laboratory KMITL",
    alternateName: ALT_NAMES,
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

  // สี่คอลัมน์ตามชั้นปี ป.โท มีไม่กี่คน จึงอยู่ใต้ปี 4 ในคอลัมน์แรก
  const years = YEARS.map((year) => ({
    year,
    members: sortPeople(allPeople.filter((m) => m.year === year)),
  })).filter((g) => g.members.length);
  const isGrad = (y: (typeof YEARS)[number]) => typeof y !== "number";
  const [firstYear, ...otherYears] = years.filter((g) => !isGrad(g.year));
  const yearColumns = [
    [firstYear, ...years.filter((g) => isGrad(g.year))].filter(Boolean),
    ...otherYears.map((g) => [g]),
  ];
  // year = ใส่ที่การ์ดแรกของชั้นปีในแถวเลื่อน  clone = การ์ดซ้ำท้ายแถว โปรแกรมอ่านหน้าจอและปุ่ม Tab ข้ามไป
  const personCard = (
    m: (typeof allPeople)[number],
    { year, clone }: { year?: string; clone?: boolean } = {},
  ) => (
    <li
      key={m.slug}
      data-year={year}
      data-clone={clone}
      aria-hidden={clone}
    >
      <Link
        className="face"
        href={`/profile/${m.slug}`}
        tabIndex={clone ? -1 : undefined}
      >
        <span className="face__pop">
          {m.image ? (
            <Photo
              src={m.image}
              alt=""
              hint="รูปรายคน 3:4"
              shape="tall"
              sizes="(min-width: 48rem) 20rem, 50vw"
            />
          ) : (
            <div className="shot shot--tall shot--initial" aria-hidden="true">
              {initial(m.nick)}
            </div>
          )}
          <span className="face__cap">
            <strong>{m.nick}</strong>{" "}
            <span className="face__year">
              {[yearLabel(m.year), labTag(m.labs)].filter(Boolean).join(", ")}
            </span>
          </span>
        </span>
      </Link>
    </li>
  );

  return (
    <PubShell source={source}>
      <PageMotion />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON_LD }}
      />
      <section className="pub-wrap pub-hero">
        <h1>
          {HERO.titleAccent.split(" ").map((w) => (
            <span key={w}>{w} </span>
          ))}
          <span className="pub-hero__th">
            <Thai>{HERO.title}</Thai>
          </span>
        </h1>
        {/* สองแผ่นสีโลโก้พิมพ์ทับกันข้างรูป ส่วนที่ซ้อนกันเข้มขึ้นเองด้วย multiply */}
        <div className="pub-cross">
          <div className="pub-cross__blue" />
          <div className="pub-cross__photo">
            <Photo
              src={HERO.image}
              alt="ห้องแล็บระหว่างกิจกรรม Hardware Training"
              hint="รูปแล็บหรือรูปรวม 16:9"
              shape="fill"
              sizes="(min-width: 60rem) 52rem, 100vw"
              priority
            />
          </div>
          <div className="pub-cross__red">
            <p className="pub-lede">
              <Thai>{HERO.lede}</Thai>
            </p>
            <div className="pub-actions">
              {works.length ? (
                <a className="btn btn--primary" href="#work">
                  ดูกิจกรรม
                </a>
              ) : null}
              <a
                className={works.length ? "btn" : "btn btn--primary"}
                href="#contact"
              >
                ติดต่อเรา
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-wrap pub-sec" id="about" aria-labelledby="about-h">
        <h2 id="about-h">{ABOUT.title}</h2>
        <p className="pub-lede about__lede">
          <Thai>{ABOUT.lede}</Thai>
        </p>
        <div className="about">
          <div className="about__photo">
            <Photo
              src={ABOUT.image}
              alt="หัวแร้ง ที่ดูดตะกั่ว คีม และสายไฟบนโต๊ะปฏิบัติการ"
              hint="รูปเครื่องมือ"
              shape="fill"
              sizes="(min-width: 60rem) 36rem, 100vw"
            />
          </div>
          <ul className="about__list">
            {ABOUT.items.map((a) => (
              <li key={a.title}>
                <h3>{a.title}</h3>
                <p>
                  <Thai>{a.detail}</Thai>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="pub-wrap">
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
          <h2 id="work-h">ผลงานและกิจกรรม</h2>
          <ul className="bill">
            {works.map((w) => {
              const body = (
                <>
                  <div className="bill__text">
                    <h3>{w.title}</h3>
                    <span>{w.tag}</span>
                    {w.client ? <span>{w.client}</span> : null}
                    {w.detail ? <p>{w.detail}</p> : null}
                  </div>
                  <Photo
                    src={w.image}
                    alt=""
                    hint="รูปผลงาน 16:9"
                    shape="wide"
                    sizes="(min-width: 60rem) 36rem, 100vw"
                  />
                </>
              );
              return (
                <li key={w.slug}>
                  {allWorks.length ? (
                    <Link className="bill__row" href={`/activities/${w.slug}`}>
                      {body}
                    </Link>
                  ) : (
                    <div className="bill__row">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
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
          className="pub-sec pub-people"
          id="people"
          aria-labelledby="people-h"
        >
          <div className="pub-wrap">
            <PeopleView
              title={
                <div>
                  <h2 id="people-h">สมาชิก</h2>
                  <p className="pub-lede">
                    <Thai>{PEOPLE_LEDE}</Thai>
                  </p>
                </div>
              }
              years={years.map((g) => ({
                key: String(g.year),
                label: yearLabel(g.year),
              }))}
              row={years.flatMap((g) =>
                g.members.map((m, i) =>
                  personCard(m, { year: i ? undefined : String(g.year) }),
                ),
              )}
              clones={
                allPeople.length > 8
                  ? years
                      .flatMap((g) => g.members)
                      .slice(0, 8)
                      .map((m) => personCard(m, { clone: true }))
                  : null
              }
              all={
                <div className="roster">
                  {yearColumns.map((groups) => (
                    <div key={String(groups[0].year)}>
                      {groups.map((g) => (
                        <section key={String(g.year)} aria-label={yearLabel(g.year)}>
                          <h3>{yearLabel(g.year)}</h3>
                          <ul>{g.members.map((m) => personCard(m))}</ul>
                        </section>
                      ))}
                    </div>
                  ))}
                </div>
              }
            />
          </div>
        </section>
      ) : null}

      <section
        className="pub-contact"
        id="contact"
        aria-labelledby="contact-h"
      >
        <div className="pub-wrap">
          <h2 id="contact-h">ติดต่อเรา</h2>
          <div className="pub-contact__row">
            {CONTACT.address ? (
              <div>
                <h3>ที่ตั้ง</h3>
                <p>
                  <Thai>{CONTACT.address}</Thai>
                </p>
              </div>
            ) : null}
            <ul>
              {CONTACT.links.map((l) => (
                <li key={l.href}>
                  <a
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
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </PubShell>
  );
}
