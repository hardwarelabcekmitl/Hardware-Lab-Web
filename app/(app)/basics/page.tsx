import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, LevelPill, Ring, Stub } from "@/components/ui";
import { basicsDone, basicsOf, level, verifiedState } from "@/lib/derive";
import { getRoster } from "@/lib/roster";
import { courseName } from "@/lib/courses";
import { NotesThread } from "@/components/notes-thread";
import { getMember, isCommittee } from "@/lib/auth";
import { getNotes, groupByTarget } from "@/lib/notes";
import { EvidenceBox } from "@/components/evidence-box";
import { getEvidence } from "@/lib/evidence";
import { getGuides } from "@/lib/guides";
import { getMyGrades } from "@/lib/grades";
import { coursesForSkill, passed } from "@/lib/skill-courses";

export const metadata: Metadata = { title: "พื้นฐาน" };

// พื้นฐาน = ขีดบนของตัว T: เรื่องที่ทุกคนในแล็บควรทำได้เอง
export default async function BasicsPage() {
  const [
    { members, me: user, meId },
    member,
    allNotes,
    grades,
    evidence,
    guides,
  ] = await Promise.all([
    getRoster(),
    getMember(),
    getNotes("basic:"),
    getMyGrades(),
    getEvidence({ prefix: "skill:" }),
    getGuides(),
  ]);
  // จำนวนคู่มือของแต่ละทักษะ
  const guideCount = (id: string) =>
    guides.items.filter((g) => g.about === `skill:${id}`).length;
  const { skills } = await getCatalog();
  const BASICS = basicsOf(skills);
  const mine = meId ? evidence.items.filter((e) => e.person === meId) : [];
  const notes = groupByTarget(allNotes);
  const viewer = {
    userId: member?.userId ?? "",
    committee: isCommittee(member),
  };
  const total = Math.max(members.length, 1);

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>พื้นฐาน</h1>
              <p className="lede">
                เรื่องที่สมาชิกทุกคนควรทำได้เอง ก่อนเรียนต่อในสายที่สนใจ
              </p>
            </div>
          </div>
          <Ring
            n={basicsDone(skills, user)}
            total={BASICS.length}
            label="ของฉัน"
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

        <section className="card">
          <CardHead title="รายการพื้นฐาน">
            <span className="count">{BASICS.length}</span>
          </CardHead>
          <ul className="skills">
            {BASICS.map((s) => {
              const teachers = members.filter(
                (m) => level(m, s.id) === 3,
              ).length;
              return (
                <li key={s.id} className="skill skill--tall">
                  <span>
                    <Link
                      className="skill__title skill__link"
                      href={`/skills/${s.id}`}
                    >
                      {s.name}
                      <Icon name="arrow" className="icon--sm" />
                    </Link>
                    <span className="skill__note">
                      {s.verify ? `วิธีตรวจ: ${s.verify}` : "ยังไม่ได้เขียนวิธีตรวจ"}
                    </span>
                    {s.courses?.length ? (
                      <span className="chips skill__courses">
                        <span className="skill__courses-label">เรียนในวิชา</span>
                        {coursesForSkill(s, grades).map((c) => (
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
                              <span className="chip__grade">
                                {grades[c.code]}
                              </span>
                            ) : null}
                          </Link>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <span className="skill__end">
                    <Link
                      className="chip chip--teach chip--link"
                      href={`/members?skill=${s.id}&rel=teach`}
                      aria-label={`สอนได้ ${teachers} คน ดูรายชื่อ`}
                    >
                      <Icon name="cap" className="icon--sm" />
                      {teachers}
                    </Link>
                    <LevelPill
                      lv={level(user, s.id)}
                      verified={verifiedState(user, s.id)}
                    />
                  </span>
                  {guideCount(s.id) ? (
                    <Link
                      className="more-link skill__guides"
                      href={`/guides?about=skill:${s.id}`}
                    >
                      <Icon name="book" className="icon--sm" />
                      คู่มือ {guideCount(s.id)}
                    </Link>
                  ) : null}
                  <details className="skill__more">
                    <summary>
                      <Icon name="chat" className="icon--sm" />
                      ส่งผลงานและห้องคุย {notes[`basic:${s.id}`]?.length ?? 0}
                      {mine.some(
                        (e) =>
                          e.target === `skill:${s.id}` &&
                          e.status === "pending",
                      ) ? (
                        <span className="skill__wait">รอตรวจ</span>
                      ) : null}
                    </summary>
                    <EvidenceBox
                      target={`skill:${s.id}`}
                      mine={mine.filter((e) => e.target === `skill:${s.id}`)}
                      canSubmit={Boolean(meId)}
                    />
                    <NotesThread
                      channel={s.name}
                      target={`basic:${s.id}`}
                      notes={notes[`basic:${s.id}`] ?? []}
                      viewer={viewer}
                      compact
                    />
                  </details>
                </li>
              );
            })}
          </ul>
          <Stub>ร่างแรก 11 ข้อ รอกรรมการแล็บตรวจและปรับ</Stub>
        </section>
      </div>

      <aside className="card side" aria-labelledby="lab-title">
        <CardHead title="ทั้งแล็บทำได้เองกี่คน" id="lab-title" />
        <ul className="gap-list">
          {BASICS.map((s) => {
            const n = members.filter((m) => level(m, s.id) >= 2).length;
            return (
              <li key={s.id}>
                <div className="gap gap--static">
                  <span className="gap__name">{s.name}</span>
                  <span className="gap__row">
                    <Icon name="check" className="icon--sm ico-teach" />
                    <span className="gap__bar gap__bar--teach">
                      <i
                        style={{ width: `${Math.round((100 * n) / total)}%` }}
                      />
                    </span>
                    <span className="gap__n">{n}</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
