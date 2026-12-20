import type { Metadata } from "next";
import { addSampleProfile } from "@/lib/dev-sample";
import { getCatalog } from "@/lib/catalog-server";
import { Columns } from "@/components/columns";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { NotesThread } from "@/components/notes-thread";
import { SessionCard } from "@/components/session-card";
import {
  Avatar,
  CardHead,
  GapLegend,
  GapList,
  LevelPill,
  MoreLink,
  Ring,
} from "@/components/ui";
import { canReview, getMember, isCommittee } from "@/lib/auth";
import { basicsOf, basicsDone, gapRows, level, trackName } from "@/lib/derive";
import { getEvents } from "@/lib/events";
import { EVENT_KIND } from "@/lib/event-format";
import { getEvidence } from "@/lib/evidence";
import { getMyGrades } from "@/lib/grades";
import { getInbox } from "@/lib/inbox";
import { getLoanInbox } from "@/lib/inventory";
import { allPages } from "@/lib/nav";
import { ANNOUNCE, getNotes } from "@/lib/notes";
import { hasProfile } from "@/lib/profiles";
import { getProjects } from "@/lib/projects";
import { getPublicData } from "@/lib/public-data";
import { getRoster } from "@/lib/roster";
import { isUpcoming } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { dateParts, dayKey, hhmm } from "@/lib/thai-date";
import { getReportInbox } from "@/lib/reports";

export const metadata: Metadata = { title: "หน้าแรก" };

// หน้าแรกหลังล็อกอิน: เรื่องของฉันก่อน (ต้องทำอะไรต่อ มีอะไรใหม่) แล้วค่อยเป็นเรื่องของแล็บ
// ลำดับ: ขั้นเริ่มต้นที่ยังไม่ทำ, ของฉันตอนนี้กับประกาศ, สิ่งที่กำลังจะมา (ปฏิทินและรอบสอน) กับพื้นฐานที่ขาด, ทางไปหน้าอื่น
export default async function HomePage() {
  const [
    { members, me: user, meId, hidden },
    member,
    { items, now },
    grades,
    evidence,
    announce,
    { people },
    projects,
  ] = await Promise.all([
    getRoster(),
    getMember(),
    getSessions(),
    getMyGrades(),
    getEvidence(),
    getNotes(ANNOUNCE),
    getPublicData(),
    getProjects(),
  ]);
  // ปฏิทิน 14 วันข้างหน้า (กิจกรรมที่กรรมการเพิ่ม ไม่รวมรอบสอนซึ่งมีการ์ดของตัวเอง)
  const soon = (await getEvents(now, now + 14 * 864e5)).items.slice(0, 4);
  const catalog = await getCatalog();
  const { skills } = catalog;
  const BASICS = basicsOf(skills);
  const committee = isCommittee(member);
  const profile = (await addSampleProfile([...people, ...hidden])).find(
    (p) => p.id === meId,
  )?.profile;
  const inbox = await getInbox({
    meId,
    userId: member?.userId ?? "",
    canReview: (target) => canReview(member, target),
    sessions: items,
    evidence: evidence.items,
    now,
    catalog,
    projects: projects.items,
    loans: [
      ...(await getLoanInbox({
      meId,
      roomAccess: Boolean(member?.roomAccess),
      committee,
      memberIds: members.map((m) => m.id),
    })),
      ...(await getReportInbox({ meId, committee, now })),
    ],
  });

  const missing = BASICS.filter((s) => level(user, s.id) < 2);
  const upcoming = items
    .filter((s) => s.status === "open" && isUpcoming(s, now))
    .slice(0, 3);

  // สี่อย่างที่ทำให้ข้อมูลของคนหนึ่งคนใช้งานได้ ทำครบแล้วการ์ดนี้หายไป
  const steps = meId
    ? [
        {
          done: Object.keys(user.skills).length > 0,
          label: "ระบุระดับของตัวเองในแต่ละทักษะ",
          href: `/members/${meId}?edit=1`,
        },
        {
          done: Boolean(user.track),
          label: "เลือกสายที่สนใจ",
          href: `/members/${meId}?profile=1`,
        },
        {
          done: Boolean(profile && hasProfile(profile)),
          label: "เขียนโปรไฟล์ ใส่ผลงานและช่องทางติดต่อ",
          href: `/members/${meId}?profile=1`,
        },
        {
          done: Object.keys(grades).length > 0,
          label: "นำเข้าเกรดจาก transcript",
          href: "/grades",
        },
      ]
    : [];
  const stepsDone = steps.filter((s) => s.done).length;

  const inboxCard = (
    <section key="inbox" className="card" aria-labelledby="inbox-title">
      <CardHead title="รายการของฉัน" id="inbox-title">
        {inbox.length ? <span className="count">{inbox.length}</span> : null}
      </CardHead>
      {inbox.length ? (
        <ul className="rows">
          {inbox.map((it) => (
            <li key={it.key}>
              <Link
                className={`rowlink${it.tone ? ` rowlink--${it.tone}` : ""}`}
                href={it.href}
              >
                <Icon name={it.icon} className="icon--sm" />
                <span className="rowlink__text">
                  {it.text}
                  {it.sub ? (
                    <span className="rowlink__sub">{it.sub}</span>
                  ) : null}
                </span>
                <Icon name="arrow" className="icon--sm rowlink__go" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dash">
          ยังไม่มีรายการ รอบสอนที่ลงชื่อ ผลตรวจผลงาน และคำตอบในห้องคุยจะแสดงที่นี่
        </p>
      )}
    </section>
  );
  const upcomingCard = (
    <section key="upcoming" className="card">
      <CardHead title="กำลังจะมา">
        <MoreLink href="/calendar">เปิดปฏิทิน</MoreLink>
      </CardHead>
      {soon.length ? (
        <ul className="rows soon">
          {soon.map((e) => (
            <li key={e.id}>
              <Link
                className="rowlink"
                href={`/calendar?m=${dayKey(e.startsAt).slice(0, 7)}#d-${dayKey(e.startsAt)}`}
              >
                <Icon name="calendar" className="icon--sm" />
                <span className="rowlink__text">
                  {e.title}
                  <span className="rowlink__sub">
                    {EVENT_KIND[e.kind]} {dateParts(e.startsAt).weekday}{" "}
                    {dateParts(e.startsAt).short}
                    {e.allDay ? "" : ` ${hhmm(e.startsAt)} น.`}
                  </span>
                </span>
                <Icon name="arrow" className="icon--sm rowlink__go" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {upcoming.length ? (
        <ul className="sess-list">
          {upcoming.map((s) => (
            <SessionCard
              key={s.id}
              s={s}
              committee={committee}
              now={now}
              compact
            />
          ))}
        </ul>
      ) : (
        <p className="dash">
          {soon.length ? "ยังไม่มีรอบสอน" : "ยังไม่มีรอบสอนหรือกิจกรรม"}{" "}
          สมาชิกที่สอนเรื่องใดได้ <Link href="/sessions">เปิดรอบสอน</Link>ได้
        </p>
      )}
    </section>
  );
  const announceCard = (
    <section key="announce" className="card" aria-labelledby="ann-title">
      <CardHead title="ประกาศ" id="ann-title" />
      <NotesThread
        target={ANNOUNCE}
        notes={announce}
        viewer={{ userId: member?.userId ?? "", committee }}
        channel="ประกาศ"
        compact
        canPost={committee}
        intro={
          committee
            ? "ประกาศถึงสมาชิกทุกคน ทุกคนตอบในเธรดของประกาศได้"
            : "ประกาศจากกรรมการแล็บ ตอบหรือถามต่อในเธรดของประกาศได้"
        }
      />
    </section>
  );
  const basicsCard = (
    <section key="basics" className="card">
      <CardHead title="พื้นฐานที่ยังขาด">
        <MoreLink href="/basics">ดูทั้งหมด</MoreLink>
      </CardHead>
      {missing.length ? (
        <>
          <ul className="skills">
            {missing.slice(0, 4).map((s) => (
              <li key={s.id} className="skill">
                <span>{s.name}</span>
                <span className="skill__end">
                  <LevelPill lv={level(user, s.id)} />
                </span>
              </li>
            ))}
          </ul>
          {missing.length > 4 ? (
            <p className="hint">และอีก {missing.length - 4} ข้อ</p>
          ) : null}
        </>
      ) : (
        <p className="dash">ครบทุกข้อแล้ว</p>
      )}
    </section>
  );

  // ความสูงโดยประมาณของแต่ละใบ (1 = หนึ่งแถว) ใช้แบ่งคอลัมน์ให้สมดุล
  const upcomingEvents = soon.length;
  const cards = [
    {
      key: "inbox",
      node: inboxCard,
      weight: 1 + (inbox.length ? inbox.length * 1.4 : 1),
    },
    {
      key: "upcoming",
      node: upcomingCard,
      weight:
        1 +
        upcomingEvents * 1.3 +
        (upcoming.length ? upcoming.length * 3.4 : 1),
    },
    {
      key: "announce",
      node: announceCard,
      weight:
        2 +
        announce.filter((n) => n.parent_id === null).length * 2 +
        (committee ? 2 : 0),
    },
    {
      key: "basics",
      node: basicsCard,
      weight: missing.length
        ? 1 + Math.min(missing.length, 4) * 1.2 + (missing.length > 4 ? 0.6 : 0)
        : 2,
    },
  ];

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <Avatar member={user} large />
            <div>
              <h1>สวัสดี {user.nick}</h1>
              <div className="chips">
                {user.year ? <span className="chip">{user.year}</span> : null}
                {user.track ? (
                  <span className="chip">{trackName(user.track)}</span>
                ) : (
                  <Link className="chip chip--link" href="/tracks">
                    เลือกสายที่สนใจ
                  </Link>
                )}
              </div>
            </div>
          </div>
          <Ring
            n={basicsDone(skills, user)}
            total={BASICS.length}
            label="พื้นฐาน"
          />
          {user.id ? (
            <Link
              className="btn btn--primary"
              href={`/members/${user.id}?edit=1`}
            >
              <Icon name="pencil" />
              แก้ไขทักษะ
            </Link>
          ) : null}
        </section>

        {!meId ? (
          <p className="form__error" role="status">
            บัญชีนี้เข้าสู่ระบบได้ แต่ยังไม่มีการ์ดสมาชิก จึงยังแก้ไขทักษะและโปรไฟล์ไม่ได้
            แจ้งกรรมการแล็บให้สร้างการ์ดให้
          </p>
        ) : null}

        {/* อยู่ใต้หัวหน้าโดยตั้งใจ: Pentor อยากให้เห็นทุกครั้งจนกว่าจะทำครบ (เคยลองย้ายไปคอลัมน์ขวาแล้วให้ย้ายกลับ 25 พ.ย. 2569) */}
        {steps.length && stepsDone < steps.length ? (
          <section className="card" aria-labelledby="setup-title">
            <CardHead title="เริ่มต้นใช้งาน" id="setup-title">
              <span className="count">
                {stepsDone}/{steps.length}
              </span>
            </CardHead>
            <ol className="rows">
              {steps.map((s) => (
                <li key={s.label}>
                  {s.done ? (
                    <span className="rowlink is-done">
                      <Icon name="check" className="icon--sm" />
                      <span className="rowlink__text">{s.label}</span>
                    </span>
                  ) : (
                    <Link className="rowlink" href={s.href}>
                      <Icon name="circle" className="icon--sm" />
                      <span className="rowlink__text">{s.label}</span>
                      <Icon name="arrow" className="icon--sm rowlink__go" />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* สี่ใบนี้สูงต่างกันมากตามข้อมูล จึงแบ่งเป็นสองคอลัมน์ที่สูงใกล้กัน ไม่จับคู่เป็นแถว (components/columns.tsx) */}
        <Columns cards={cards} />

        <section className="card">
          <CardHead title="ไปที่" />
          <div className="tiles">
            {allPages(member?.perms ?? [])
              .filter((n) => n.id !== "home")
              .map((n) => (
                <Link key={n.id} className="tile" href={n.href}>
                  <Icon name={n.icon} />
                  <span className="tile__name">{n.label}</span>
                </Link>
              ))}
          </div>
        </section>
      </div>

      <aside className="card side" aria-labelledby="gap-title">
        <CardHead title="เรื่องที่สมาชิกอยากเรียน" id="gap-title">
          <GapLegend />
        </CardHead>
        {gapRows(skills, members).length ? (
          <GapList rows={gapRows(skills, members).slice(0, 5)} />
        ) : (
          <p className="side__none">
            ยังไม่มีสมาชิกเลือกเรื่องที่อยากเรียน เลือกได้ในหน้าแก้ไขทักษะ
          </p>
        )}
      </aside>
    </>
  );
}
