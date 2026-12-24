import type { Metadata } from "next";
import { addSampleProfile } from "@/lib/dev-sample";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MonthGrid } from "@/components/month-grid";
import { NotesThread } from "@/components/notes-thread";
import {
  Avatar,
  CardHead,
  LevelPill,
  MoreLink,
  Ring,
} from "@/components/ui";
import {
  CAL_KIND,
  isMonth,
  monthGrid,
  monthOf,
  timeText,
  toCalItems,
} from "@/lib/calendar";
import { canReview, getMember, isCommittee } from "@/lib/auth";
import { basicsOf, basicsDone, level, trackName } from "@/lib/derive";
import { getEvents } from "@/lib/events";
import { getEvidence } from "@/lib/evidence";
import { getMyGrades } from "@/lib/grades";
import { getInbox, isDuty, type InboxItem } from "@/lib/inbox";
import { getLoanInbox } from "@/lib/inventory";
import { NAV, allPages } from "@/lib/nav";
import { ANNOUNCE, getNotes } from "@/lib/notes";
import { hasProfile } from "@/lib/profiles";
import { getProjects } from "@/lib/projects";
import { getPublicData } from "@/lib/public-data";
import { getRoster } from "@/lib/roster";
import { getSessions } from "@/lib/sessions";
import { dateParts, dayKey } from "@/lib/thai-date";
import { getReportInbox } from "@/lib/reports";

export const metadata: Metadata = { title: "หน้าแรก" };

type Props = { searchParams: Promise<{ m?: string }> };

// หน้าแรกหลังล็อกอิน: ปฏิทินทั้งเดือนขึ้นก่อน ตามด้วยเรื่องของฉันที่ควรทำต่อ
// คอลัมน์ขวา: ขั้นเริ่มต้นที่ยังไม่ทำ งานกรรมการ ประกาศ และพื้นฐานที่ขาด /home?m=2026-12 เปิดเดือนที่ระบุ
export default async function HomePage({ searchParams }: Props) {
  const { m } = await searchParams;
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
  const month = isMonth(m) ? m : monthOf(now);
  const grid = monthGrid(month);
  // อ่านให้ถึง 14 วันข้างหน้าด้วย รายการใต้ปฏิทินจึงถูกต้องแม้อยู่ปลายเดือนหรือเปิดเดือนอื่น
  const events = await getEvents(
    Math.min(grid.from, now),
    Math.max(grid.to, now + 14 * 864e5),
  );
  const calItems = toCalItems(events.items, items, projects.items);
  const soon = calItems
    .filter((it) => new Date(it.end ?? it.start).getTime() >= now || dayKey(it.start) >= dayKey(now))
    .slice(0, 3);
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

  const duties = inbox.filter(isDuty);
  const own = inbox.filter((it) => !isDuty(it));
  // เรื่องที่เลยกำหนดหรือต้องแก้ขึ้นเป็นใบใหญ่ก่อน
  const first = own.find((it) => it.tone === "warn") ?? own[0];
  const rest = own.filter((it) => it !== first);
  const inboxRows = (list: InboxItem[]) => (
    <ul className="rows">
      {list.map((it) => (
        <li key={it.key}>
          <Link
            className={`rowlink${it.tone ? ` rowlink--${it.tone}` : ""}`}
            href={it.href}
          >
            <Icon name={it.icon} className="icon--sm" />
            <span className="rowlink__text">
              {it.text}
              {it.sub ? <span className="rowlink__sub">{it.sub}</span> : null}
            </span>
            <Icon name="arrow" className="icon--sm rowlink__go" />
          </Link>
        </li>
      ))}
    </ul>
  );

  // ทางไปหน้าอื่น จัดกลุ่มตามหมวดในเมนู หน้าที่ไม่มีหมวดและหน้าจากปุ่มบนแถบบนรวมอยู่ใน "อื่น ๆ"
  const OTHER = "อื่น ๆ";
  const topBar = NAV.filter((n) => n.top).map((n) => n.label);
  const goto = new Map<string, ReturnType<typeof allPages>>();
  for (const n of allPages(member?.perms ?? [])) {
    if (n.id === "home") continue;
    const group = n.group && !topBar.includes(n.group) ? n.group : OTHER;
    goto.set(group, [...(goto.get(group) ?? []), n]);
  }

  return (
    <>
      <header className="hello stack--full">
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
        {user.id ? (
          <Link className="btn" href={`/members/${user.id}?edit=1`}>
            <Icon name="pencil" />
            แก้ไขทักษะ
          </Link>
        ) : null}
      </header>

      <div className="stack">
        {!meId ? (
          <p className="form__error" role="status">
            บัญชีนี้เข้าสู่ระบบได้ แต่ยังไม่มีการ์ดสมาชิก จึงยังแก้ไขทักษะและโปรไฟล์ไม่ได้
            แจ้งกรรมการแล็บให้สร้างการ์ดให้
          </p>
        ) : null}

        <section className="card" aria-labelledby="cal-month">
          <MonthGrid month={month} now={now} items={calItems} path="/home" />
          <div className="soon">
            <CardHead title="กำลังจะมา">
              <MoreLink href="/calendar">เปิดปฏิทิน</MoreLink>
            </CardHead>
            {soon.length ? (
              <ul className="rows">
                {soon.map((it) => {
                  const day = dayKey(it.start);
                  return (
                    <li key={it.key}>
                      <Link
                        className="rowlink"
                        href={
                          it.href ??
                          `/calendar?m=${day.slice(0, 7)}#d-${day}`
                        }
                      >
                        <span
                          className={`cal__key soon__key cal__chip--${it.kind}`}
                          aria-hidden="true"
                        />
                        <span className="rowlink__text">
                          {it.title}
                          <span className="rowlink__sub">
                            {CAL_KIND[it.kind]} {dateParts(it.start).weekday}{" "}
                            {dateParts(it.start).short} {timeText(it)}
                          </span>
                        </span>
                        <Icon name="arrow" className="icon--sm rowlink__go" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="dash">
                ยังไม่มีรอบสอนหรือกิจกรรม สมาชิกที่สอนเรื่องใดได้{" "}
                <Link href="/sessions">เปิดรอบสอน</Link>ได้
              </p>
            )}
          </div>
        </section>

        {first ? (
          <section
            className={`card now${first.tone ? ` now--${first.tone}` : ""}`}
            aria-labelledby="now-title"
          >
            <Icon name={first.icon} className="now__ico" />
            <div className="now__text">
              <h2 id="now-title">{first.text}</h2>
              {first.sub ? <p>{first.sub}</p> : null}
            </div>
            <Link className="btn btn--primary" href={first.href}>
              เปิดดู
            </Link>
          </section>
        ) : null}
        {rest.length || !first ? (
          <section className="card" aria-labelledby="inbox-title">
            <CardHead title={first ? "ต่อจากนั้น" : "รายการของฉัน"} id="inbox-title">
              {rest.length ? <span className="count">{rest.length}</span> : null}
            </CardHead>
            {rest.length ? (
              inboxRows(rest)
            ) : (
              <p className="dash">
                ยังไม่มีรายการ รอบสอนที่ลงชื่อ ผลตรวจผลงาน และคำตอบในห้องคุยจะแสดงที่นี่
              </p>
            )}
          </section>
        ) : null}
      </div>

      <aside className="stack" aria-label="ขั้นเริ่มต้น ประกาศ และพื้นฐาน">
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

        {duties.length ? (
          <section className="card" aria-labelledby="duty-title">
            <CardHead title="งานกรรมการ" id="duty-title">
              <span className="count">{duties.length}</span>
            </CardHead>
            {inboxRows(duties)}
          </section>
        ) : null}

        <section className="card" aria-labelledby="ann-title">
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

        <section className="card" aria-labelledby="basics-title">
          <CardHead title="พื้นฐานที่ยังขาด" id="basics-title">
            <MoreLink href="/basics">ดูทั้งหมด</MoreLink>
          </CardHead>
          <Ring
            n={basicsDone(skills, user)}
            total={BASICS.length}
            label="พื้นฐาน"
          />
          {missing.length ? (
            <>
              <ul className="skills soon__skills">
                {missing.slice(0, 4).map((s) => (
                  <li key={s.id} className="skill">
                    <Link className="skill__link" href={`/skills/${s.id}`}>
                      {s.name}
                    </Link>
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
      </aside>

      <section className="card stack--full">
        <CardHead title="ทุกหน้าในเว็บ" />
        <div className="goto">
          {[...goto].map(([group, pages]) => (
            <section key={group} aria-label={group}>
              <h3 className="goto__h">
                <Icon
                  name={group === OTHER ? "list" : pages[0].icon}
                  className="icon--sm"
                />
                {group}
              </h3>
              <ul className="goto__list">
                {pages.map((n) => (
                  <li key={n.id}>
                    <Link href={n.href}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
