import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceBox } from "@/components/evidence-box";
import { Icon } from "@/components/icons";
import { NotesThread } from "@/components/notes-thread";
import { SkillNote } from "@/components/skill-note";
import { Avatar, CardHead, LevelPill } from "@/components/ui";
import { getMember, isCommittee } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { courseName } from "@/lib/courses";
import { LEVELS, TEACH_DEFAULT, type Level, type Member } from "@/lib/data";
import { level, skillById, verifiedState } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getMyGrades } from "@/lib/grades";
import { GUIDE_KIND } from "@/lib/guide-format";
import { getGuides } from "@/lib/guides";
import { getNotes } from "@/lib/notes";
import { getRoster } from "@/lib/roster";
import { dateParts, isUpcoming, timeRange } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { coursesForSkill, passed } from "@/lib/skill-courses";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { skills } = await getCatalog();
  return { title: skillById(skills, id)?.name ?? "ไม่พบทักษะนี้" };
}

// หน้าของทักษะหนึ่งเรื่อง: เกณฑ์ของแต่ละระดับ ระดับของฉัน สมาชิกที่ทำได้ คู่มือ รอบสอน และห้องคุย
// ทุกอย่างของทักษะนี้อยู่ที่เดียว (Pentor ขอ 25 พ.ย. 2569)
export default async function SkillPage({ params }: Props) {
  const { id } = await params;
  const { skills } = await getCatalog();
  const skill = skillById(skills, id);
  if (!skill) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบทักษะนี้</h3>
          <p>ทักษะอาจถูกนำออกจากรายการ หรือลิงก์ไม่ถูกต้อง</p>
          <Link className="btn" href="/basics">
            กลับไปหน้าพื้นฐาน
          </Link>
        </div>
      </section>
    );
  }
  const target = `skill:${skill.id}`;
  const room = `basic:${skill.id}`;
  const [
    { members, me, meId },
    member,
    evidence,
    notes,
    guides,
    { items: sessions, now },
    grades,
  ] = await Promise.all([
    getRoster(),
    getMember(),
    getEvidence({ prefix: target }),
    getNotes(room),
    getGuides(),
    getSessions(),
    getMyGrades(),
  ]);
  const committee = isCommittee(member);
  const mine = meId
    ? evidence.items.filter((e) => e.person === meId && e.target === target)
    : [];
  const myLevel = level(me, skill.id);
  const cap = me.caps?.[skill.id];

  // คนที่รับรองแล้วขึ้นก่อน แล้วเรียงตามชื่อ
  const group = (lv: Level) =>
    members
      .filter((m) => level(m, skill.id) === lv)
      .sort(
        (a, b) =>
          Number(verifiedState(b, skill.id)) -
            Number(verifiedState(a, skill.id)) ||
          a.nick.localeCompare(b.nick, "th"),
      );
  const teachers = group(3);
  const doers = group(2);
  const learning = members.filter((m) => level(m, skill.id) === 1).length;
  const wanting = members.filter((m) => m.want.includes(skill.id)).length;
  const about = guides.items.filter((g) => g.about === target);
  const coming = sessions.filter(
    (s) => s.topic === target && s.status === "open" && isUpcoming(s, now),
  );
  const courses = coursesForSkill(skill, grades);

  const people = (list: Member[]) => (
    <ul className="sk-people">
      {list.map((m) => (
        <li key={m.id} className="sk-person">
          <Link className="sk-person__who" href={`/members/${m.id}`}>
            <Avatar member={m} />
            <span>
              <span className="sk-person__name">{m.nick}</span>
              <span className="sk-person__year">{m.year}</span>
            </span>
          </Link>
          <span
            className={verifiedState(m, skill.id) ? "lvsrc lvsrc--ok" : "lvsrc"}
          >
            {verifiedState(m, skill.id) ? "รับรองแล้ว" : "ระบุเอง"}
          </span>
          {m.notes?.[skill.id] ? (
            <p className="sk-person__note">{m.notes[skill.id]}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <p className="hint">
              <Link href="/basics">
                {skill.group === "basic" ? "พื้นฐาน" : "ทักษะเฉพาะทาง"}
              </Link>
            </p>
            <h1>{skill.name}</h1>
            {courses.length ? (
              <div className="chips skill__courses">
                <span className="skill__courses-label">เรียนในวิชา</span>
                {courses.map((c) => (
                  <Link
                    key={c.code}
                    className={`chip chip--link${passed(grades[c.code]) ? " chip--passed" : ""}`}
                    href={`/courses/${c.code}`}
                  >
                    {passed(grades[c.code]) ? (
                      <Icon name="check" className="icon--sm" />
                    ) : null}
                    {courseName(c)}
                    {grades[c.code] ? (
                      <span className="chip__grade">{grades[c.code]}</span>
                    ) : null}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <LevelPill lv={myLevel} verified={verifiedState(me, skill.id)} />
        {meId ? (
          <Link className="btn" href={`/members/${meId}?edit=1`}>
            <Icon name="pencil" />
            แก้ไขระดับของฉัน
          </Link>
        ) : null}
      </section>

      <div className="duo">
        <section className="card" aria-labelledby="sk-criteria">
          <CardHead title="เกณฑ์ของแต่ละระดับ" id="sk-criteria">
            {committee ? (
              <Link className="more-link" href="/manage/catalog">
                <Icon name="pencil" className="icon--sm" />
                แก้เกณฑ์
              </Link>
            ) : null}
          </CardHead>
          <dl className="criteria">
            <div>
              <dt>{LEVELS[2]}</dt>
              <dd>
                {skill.verify ?? (
                  <span className="dash">ยังไม่ได้เขียนเกณฑ์ของระดับนี้</span>
                )}
              </dd>
            </div>
            <div>
              <dt>{LEVELS[3]}</dt>
              <dd>
                {skill.teach ?? TEACH_DEFAULT}
                {skill.teach ? null : (
                  <span className="criteria__default">
                    เกณฑ์กลาง ใช้กับทุกทักษะที่ยังไม่ได้เขียนเกณฑ์ของตัวเอง
                  </span>
                )}
              </dd>
            </div>
          </dl>
          <p className="hint">
            ระดับที่มีคำว่า &quot;รับรองแล้ว&quot;
            คือระดับที่กรรมการตรวจจากผลงานหรือดูต่อหน้าแล้ว ส่วน &quot;ระบุเอง&quot;
            คือระดับที่สมาชิกประเมินตัวเอง
          </p>
        </section>

        <section className="card" aria-labelledby="sk-mine">
          <CardHead title="ของฉัน" id="sk-mine" />
          {cap !== undefined && cap < 3 ? (
            <p className="hint sk-cap">
              กรรมการปรับระดับของทักษะนี้ไว้ที่ {LEVELS[cap]} ถ้าต้องการระดับที่สูงกว่า
              ส่งผลงานหรือขอตรวจต่อหน้าด้านล่าง
            </p>
          ) : null}
          <EvidenceBox target={target} mine={mine} canSubmit={Boolean(meId)} />
          {meId ? (
            <SkillNote skill={skill.id} note={me.notes?.[skill.id] ?? ""} />
          ) : null}
        </section>
      </div>

      <section className="card" aria-labelledby="sk-who">
        <CardHead title="สมาชิกที่ทำได้" id="sk-who">
          <span className="count">{teachers.length + doers.length}</span>
        </CardHead>
        {teachers.length + doers.length === 0 ? (
          <p className="dash">ยังไม่มีสมาชิกระบุว่าทำเรื่องนี้ได้</p>
        ) : (
          <div className="duo sk-groups">
            <div>
              <h3 className="sk-group">
                {LEVELS[3]} {teachers.length} คน
              </h3>
              {teachers.length ? (
                people(teachers)
              ) : (
                <p className="dash">ยังไม่มี</p>
              )}
            </div>
            <div>
              <h3 className="sk-group">
                {LEVELS[2]} {doers.length} คน
              </h3>
              {doers.length ? people(doers) : <p className="dash">ยังไม่มี</p>}
            </div>
          </div>
        )}
        <p className="hint">
          {LEVELS[1]} {learning} คน อยากเรียน {wanting} คน{" "}
          <Link href={`/members?skill=${skill.id}&rel=want`}>ดูรายชื่อ</Link>
        </p>
      </section>

      <div className="duo">
        <section className="card" aria-labelledby="sk-guides">
          <CardHead title="คู่มือของเรื่องนี้" id="sk-guides">
            <span className="count">{about.length}</span>
            <Link
              className="more-link"
              href={`/guides/new?about=${encodeURIComponent(target)}`}
            >
              <Icon name="pencil" className="icon--sm" />
              เขียนคู่มือ
            </Link>
          </CardHead>
          {about.length ? (
            <ul className="rows">
              {about.map((g) => (
                <li key={g.id}>
                  <Link className="rowlink" href={`/guides/${g.id}`}>
                    <Icon name="book" className="icon--sm" />
                    <span className="rowlink__text">
                      <span>{g.title}</span>
                      <span className="rowlink__sub">
                        {GUIDE_KIND[g.kind]}
                        {g.summary ? ` ${g.summary}` : ""}
                      </span>
                    </span>
                    <Icon name="arrow" className="icon--sm rowlink__go" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash">ยังไม่มีคู่มือของเรื่องนี้</p>
          )}
        </section>

        <section className="card" aria-labelledby="sk-sessions">
          <CardHead title="รอบสอนที่กำลังจะมา" id="sk-sessions">
            <span className="count">{coming.length}</span>
            <Link className="more-link" href="/sessions">
              ดูรอบสอนทั้งหมด
              <Icon name="arrow" className="icon--sm" />
            </Link>
          </CardHead>
          {coming.length ? (
            <ul className="rows">
              {coming.map((s) => {
                const d = dateParts(s.startsAt);
                return (
                  <li key={s.id}>
                    <Link className="rowlink" href="/sessions">
                      <Icon name="calendar" className="icon--sm" />
                      <span className="rowlink__text">
                        <span>{s.title}</span>
                        <span className="rowlink__sub">
                          {d.weekday} {d.day} {d.month} {timeRange(s)} ลงชื่อ{" "}
                          {s.people.length}/{s.seats}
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
              ยังไม่มีรอบสอนของเรื่องนี้ สมาชิกที่สอนได้เปิดรอบได้ที่หน้ารอบสอน
            </p>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="sk-chat">
        <CardHead title="ห้องคุยของเรื่องนี้" id="sk-chat" />
        <NotesThread
          channel={skill.name}
          target={room}
          // getNotes ค้นด้วยคำขึ้นต้น จึงกรองให้ตรงกับทักษะนี้
          notes={notes.filter((n) => n.target === room)}
          viewer={{ userId: member?.userId ?? "", committee }}
        />
      </section>
    </div>
  );
}
