import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, LevelPill, Ring, Stub } from "@/components/ui";
import { CURRICULA, courseName, type CurriculumId } from "@/lib/courses";
import { level, trackName } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getMyGrades } from "@/lib/grades";
import { ROOT_ID, stagesOf } from "@/lib/roadmaps";
import { getRoster } from "@/lib/roster";
import { coursesForSkill, passed } from "@/lib/skill-courses";
import { coursesOfYear, guessCurriculum } from "@/lib/year-guide";

export const metadata: Metadata = { title: "รายปี" };

type Props = { searchParams: Promise<{ y?: string; cur?: string }> };

// แต่ละปีเรียนวิชาอะไร แล็บอยากให้ทำอะไรได้เพิ่ม และตอนนี้ตัวเองอยู่ตรงไหน
// วิชามาจากเล่มหลักสูตร (เดาหลักสูตรจากเกรดที่นำเข้า เปลี่ยนเองได้) ทักษะของแต่ละปีมาจาก catalog (กรรมการแก้ได้ที่ /manage/catalog)
export default async function YearsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { skills, maps, years: YEARS_GUIDE } = await getCatalog();
  const [{ me, meId }, grades, evidence] = await Promise.all([
    getRoster(),
    getMyGrades(),
    getEvidence({ prefix: "track:" }),
  ]);
  const myYear = Number(/\d/.exec(me.year)?.[0]) || 1;
  const year =
    ([1, 2, 3, 4] as const).find((y) => String(y) === sp.y) ??
    (Math.min(myYear, 4) as 1 | 2 | 3 | 4);
  const cur: CurriculumId = CURRICULA.some((c) => c.id === sp.cur)
    ? (sp.cur as CurriculumId)
    : guessCurriculum(grades);
  const guide = YEARS_GUIDE.find((g) => g.year === year)!;
  const courses = coursesOfYear(cur, year);
  const href = (y: number, c: CurriculumId = cur) => `/years?y=${y}&cur=${c}`;

  // ทักษะสะสมถึงปีนี้ นับว่าทำได้เมื่อระดับ "ทำได้เอง" ขึ้นไป
  const upTo = YEARS_GUIDE.filter((g) => g.year <= year).flatMap(
    (g) => g.skills,
  );
  const doneUpTo = upTo.filter((id) => level(me, id) >= 2).length;

  // หัวข้อในสายของฉันที่กรรมการรับรองแล้ว เรียงตามขั้นในแผนที่
  const map = me.track ? maps[me.track] : undefined;
  const stage = map ? stagesOf(map) : {};
  const nodes = map
    ? map.nodes
        .filter((n) => n.id !== ROOT_ID)
        .sort((a, b) => stage[a.id] - stage[b.id])
    : [];
  const approvedNodes = new Set(
    evidence.items
      .filter((e) => e.person === meId && e.status === "approved")
      .map((e) => e.target),
  );
  const nodeDone = nodes.filter((n) =>
    approvedNodes.has(`track:${me.track}:${n.id}`),
  ).length;

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>แนวทางรายปี</h1>
            <p className="lede">
              แต่ละปีเรียนวิชาอะไร และแล็บคาดหวังให้ทำอะไรได้เพิ่มจากวิชา
              ใช้ดูว่าตอนนี้ตัวเองอยู่ขั้นใด
            </p>
          </div>
        </div>
        <Ring
          n={doneUpTo}
          total={Math.max(upTo.length, 1)}
          label={`ถึงปี ${year}`}
        />
      </section>

      <nav className="card year-nav" aria-label="เลือกปีและหลักสูตร">
        <div className="seg" role="list">
          {YEARS_GUIDE.map((g) => (
            <Link
              key={g.year}
              role="listitem"
              className={`seg__link${g.year === year ? " is-on" : ""}`}
              href={href(g.year)}
              aria-current={g.year === year ? "page" : undefined}
            >
              ปี {g.year}
              {g.year === myYear ? (
                <span className="visually-hidden"> (ปีของฉัน)</span>
              ) : null}
            </Link>
          ))}
        </div>
        <div className="year-nav__cur">
          <span className="hint">หลักสูตร</span>
          {CURRICULA.map((c) => (
            <Link
              key={c.id}
              className={`more-link${c.id === cur ? " is-on" : ""}`}
              href={href(year, c.id)}
              aria-current={c.id === cur ? "true" : undefined}
            >
              {c.short}
            </Link>
          ))}
        </div>
      </nav>

      <div className="duo">
        <section className="card" aria-labelledby="yr-skills">
          <CardHead title={`ปี ${year}: ${guide.focus}`} id="yr-skills" />
          {guide.skills.length ? (
            <ul className="skills">
              {guide.skills.map((id) => {
                const s = skills.find((x) => x.id === id);
                if (!s) return null;
                const cs = coursesForSkill(s, grades);
                return (
                  <li key={id} className="skill skill--tall">
                    <span>
                      <span className="skill__title">{s.name}</span>
                      {cs.length ? (
                        <span className="skill__note">
                          {cs
                            .map(
                              (c) =>
                                `${courseName(c)}${grades[c.code] ? ` (ได้ ${grades[c.code]})` : ""}`,
                            )
                            .join(", ")}
                          {cs.some((c) => passed(grades[c.code]))
                            ? " ผ่านวิชาแล้ว ทดสอบตามวิธีตรวจเพื่อยืนยันว่าทำได้จริง"
                            : ""}
                        </span>
                      ) : (
                        <span className="skill__note">
                          ไม่มีวิชาสอนตรง ๆ แล็บสอนเอง
                        </span>
                      )}
                    </span>
                    <span className="skill__end">
                      <LevelPill lv={level(me, id)} />
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {guide.trackNodes ? (
            <div className="yr-track">
              <h3 className="yr-track__title">สายของฉัน</h3>
              {map && me.track ? (
                <>
                  <p>
                    <Link href={`/tracks/${me.track}`}>
                      {trackName(me.track)}
                    </Link>{" "}
                    กรรมการรับรองแล้ว {nodeDone} จาก {nodes.length} หัวข้อ เป้าของปี{" "}
                    {year} คืออย่างน้อย {guide.trackNodes} หัวข้อ
                  </p>
                  <ol className="yr-nodes">
                    {nodes
                      .slice(0, Math.max(guide.trackNodes, nodeDone + 1))
                      .map((n) => {
                        const ok = approvedNodes.has(
                          `track:${me.track}:${n.id}`,
                        );
                        return (
                          <li key={n.id} className={ok ? "is-done" : ""}>
                            <Icon
                              name={ok ? "check" : "circle"}
                              className="icon--sm"
                            />
                            {n.name}
                          </li>
                        );
                      })}
                  </ol>
                  <Link className="btn" href={`/tracks/${me.track}`}>
                    <Icon name="branch" />
                    เปิดแผนที่และส่งผลงาน
                  </Link>
                </>
              ) : me.track ? (
                <p className="hint">
                  สาย{trackName(me.track)}ยังไม่มีแผนที่ทักษะ ส่งผลงานได้เมื่อมีแผนที่แล้ว
                </p>
              ) : (
                <p className="hint">
                  ยังไม่ได้เลือกสาย เลือกได้ที่{" "}
                  {meId ? (
                    <Link href={`/members/${meId}`}>หน้าโปรไฟล์</Link>
                  ) : (
                    "หน้าโปรไฟล์"
                  )}{" "}
                  ปุ่มแก้ไขโปรไฟล์ หรือดูสายทั้งหมดที่ <Link href="/tracks">หน้าสาย</Link>
                </p>
              )}
            </div>
          ) : null}
          <Stub>ทักษะของแต่ละปีเป็นร่างแรก รอกรรมการแล็บปรับ</Stub>
        </section>

        <section className="card" aria-labelledby="yr-courses">
          <CardHead title={`วิชาปี ${year}`} id="yr-courses">
            <span className="count">{courses.length}</span>
          </CardHead>
          <p className="hint">{CURRICULA.find((c) => c.id === cur)!.name}</p>
          {courses.length ? (
            <ul className="yr-courses">
              {courses.map((c) => {
                const g = grades[c.code];
                return (
                  <li key={c.code}>
                    <Link className="yr-course" href={`/courses/${c.code}`}>
                      <span className="yr-course__term">
                        เทอม {c.in[cur]!.term}
                      </span>
                      <span className="yr-course__name">{courseName(c)}</span>
                      {g ? (
                        <span
                          className={`chip${passed(g) ? " chip--passed" : ""}`}
                        >
                          {g}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="dash">
              ปีนี้ในแผนการเรียนไม่มีวิชาบังคับ (เป็นปีโปรเจกต์ ฝึกงาน หรือวิชาเลือก)
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
