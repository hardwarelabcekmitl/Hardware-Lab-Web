import type { Metadata } from "next";
import { can } from "@/lib/permissions";
import { getCatalog } from "@/lib/catalog-server";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Columns } from "@/components/columns";
import { CardHead, GapLegend, GapList } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { courseByCode, courseName, type Grade } from "@/lib/courses";
import { LEVELS, YEARS, type Member, type Skill } from "@/lib/data";
import {
  ALL_TRACKS,
  basicsOf,
  gapRows,
  level,
  specialsOf,
  verifiedState,
} from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getAllGradesForCommittee } from "@/lib/grades";
import { getRoster } from "@/lib/roster";
import { hasStarted, isUpcoming } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { WEEKS, getSkillLog, weeklyGains } from "@/lib/skill-log";
import { dateParts } from "@/lib/thai-date";

export const metadata: Metadata = { title: "ภาพรวม" };

// ภาพรวมของทั้งแล็บเป็นกราฟ ทุกคนในแล็บดูได้ ส่วนเกรดเห็นเฉพาะกรรมการ
// แสดงเฉพาะตัวเลขรวม ไม่มีชื่อคนและไม่จัดอันดับ (กฎดีไซน์ข้อ 7)
//
// วิธีเลือกกราฟ (ไม่ใช้ไลบรารี วาดด้วย CSS ทั้งหมด):
// - ระดับทักษะเป็นลำดับ 4 ขั้น ใช้แถบซ้อนเต็ม 100% หนึ่งแถบต่อทักษะ เรียงจากสอนได้ไปยังไม่เคยทำ
//   ส่วน "ทำได้" จึงเริ่มจากขอบซ้ายเท่ากันทุกแถว เทียบข้ามทักษะได้ด้วยตา
// - ทักษะกับชั้นปีเป็นสองมิติ ใช้ตารางระบายสี (heatmap) เป็น <table> จริง มีตัวเลขในทุกช่อง
// - นับจำนวนต่อหมวด (ชั้นปี สาย) ใช้แถบแนวนอนเรียงจากมากไปน้อย
// - สีไม่ใช่ตัวบอกอย่างเดียว: ทุกแถบมีตัวเลข และ "ยังไม่ได้บอก" เป็นลายขีด
// คนที่ยังไม่เคยบอกระดับเลยนับแยกเป็น "ยังไม่ได้บอก" ไม่นับรวมกับ "ยังไม่เคยทำ"
const started = (m: Member) => Object.keys(m.skills).length > 0;

const SEGMENTS = [
  { key: "3", label: LEVELS[3] },
  { key: "2", label: LEVELS[2] },
  { key: "1", label: LEVELS[1] },
  { key: "0", label: LEVELS[0] },
  { key: "u", label: "ยังไม่ได้ระบุ" },
] as const;

function Distribution({
  skills,
  members,
}: {
  skills: Skill[];
  members: Member[];
}) {
  return (
    <ul className="dist-list">
      {skills.map((s) => {
        const count: Record<string, number> = {
          "3": 0,
          "2": 0,
          "1": 0,
          "0": 0,
          u: 0,
        };
        members.forEach(
          (m) => (count[started(m) ? String(level(m, s.id)) : "u"] += 1),
        );
        const total = Math.max(members.length, 1);
        const can = count["3"] + count["2"];
        // ในจำนวนที่ทำได้ มีกี่คนที่ผ่านการตรวจของกรรมการแล้ว
        const sure = members.filter((m) => verifiedState(m, s.id)).length;
        const label = `${s.name}: ${SEGMENTS.map((g) => `${g.label} ${count[g.key]} คน`).join(" ")}`;
        return (
          <li key={s.id} className="dist">
            <span className="dist__name">{s.name}</span>
            <span className="dist__bar" role="img" aria-label={label}>
              {SEGMENTS.map((g) =>
                count[g.key] ? (
                  <span
                    key={g.key}
                    className={`dist__seg dist__seg--${g.key}`}
                    style={{ flexGrow: count[g.key] }}
                    title={`${g.label} ${count[g.key]} คน`}
                  >
                    {count[g.key] / total >= 0.07 ? count[g.key] : null}
                  </span>
                ) : null,
              )}
            </span>
            <span className="dist__sum">
              ทำได้ {can}
              <span className="dist__sure">รับรอง {sure}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function DistLegend() {
  // แถบคิดจากคนที่ระบุระดับแล้ว จึงไม่มีส่วน "ยังไม่ได้ระบุ" ให้อธิบาย
  return (
    <ul className="legend dist-legend">
      {SEGMENTS.filter((g) => g.key !== "u").map((g) => (
        <li key={g.key}>
          <span className={`dist__key dist__seg--${g.key}`} />
          {g.label}
        </li>
      ))}
    </ul>
  );
}

function Bars({
  rows,
  total,
}: {
  // of = ตัวหารของแถวนั้น ถ้ามี แท่งจะยาวตามสัดส่วน n ต่อ of และป้ายเขียนว่า "n จาก of"
  rows: { key: string; label: string; n: number; of?: number; href?: string }[];
  total: number;
}) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.key} className="hbar">
          {r.href ? (
            <Link className="hbar__name" href={r.href}>
              {r.label}
            </Link>
          ) : (
            <span className="hbar__name">{r.label}</span>
          )}
          <span className="hbar__track" aria-hidden="true">
            <i
              style={{
                inlineSize: `${(100 * r.n) / (r.of ? Math.max(r.of, 1) : max)}%`,
              }}
            />
          </span>
          {r.of ? (
            <span className="hbar__n hbar__n--of">
              {r.n} จาก {r.of}
            </span>
          ) : (
            <span className="hbar__n">
              {r.n}
              <span className="visually-hidden"> จาก {total} คน</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

const BANDS: { key: string; label: string; grades: Grade[] }[] = [
  { key: "a", label: "A", grades: ["A"] },
  { key: "b", label: "B+ และ B", grades: ["B+", "B"] },
  { key: "c", label: "C+ และ C", grades: ["C+", "C"] },
  { key: "d", label: "D+ และ D", grades: ["D+", "D"] },
  { key: "f", label: "F", grades: ["F"] },
];
// ต่ำกว่านี้ไม่แสดง เพราะเดาได้ว่าเกรดเป็นของใคร
const MIN_GRADES = 3;
// สัดส่วนขั้นต่ำของคนที่ระบุระดับแล้ว ก่อนจะถือว่ากราฟบอกภาพของกลุ่มนั้นได้
const LOW_COVERAGE = 0.3;

export default async function DashboardPage() {
  const [
    { members, me },
    member,
    { items: sessions, now },
    { items: evidence },
    grades,
  ] = await Promise.all([
    getRoster(),
    getMember(),
    getSessions(),
    getEvidence(),
    getAllGradesForCommittee(),
  ]);
  const { skills } = await getCatalog();
  const BASICS = basicsOf(skills);
  const SPECIALS = specialsOf(skills);
  const seesGrades = can(member?.perms, "grades.view");
  const reviews = can(member?.perms, "reviews.all");
  const log = await getSkillLog(now);
  const weeks = weeklyGains(log.items, now);
  const weekMax = Math.max(1, ...weeks.map((w) => w.total));
  const gained = weeks.reduce((n, w) => n + w.total, 0);
  const total = members.length;
  const begun = members.filter(started);

  // ชั้นปีละกี่คนที่ระบุระดับแล้ว จากสมาชิกของชั้นปีนั้น
  const byYear = YEARS.map((y) => ({
    key: y,
    label: y,
    n: begun.filter((m) => m.year === y).length,
    of: members.filter((m) => m.year === y).length,
  })).filter((r) => r.of);
  // ข้อมูลจากคนส่วนน้อยบอกภาพของทั้งแล็บไม่ได้ ต่ำกว่าเกณฑ์นี้หน้าจะบอกตรง ๆ และไม่วาดตารางแยกชั้นปี
  const lowCoverage = begun.length < total * LOW_COVERAGE;
  // ชั้นปีที่มีคนระบุระดับมากพอจะเทียบกันได้ (อย่างน้อย 3 คน และไม่น้อยกว่า 30% ของชั้นปี)
  const heatYears = YEARS.filter((y) => {
    const r = byYear.find((b) => b.key === y);
    return r ? r.n >= 3 && r.n >= r.of * LOW_COVERAGE : false;
  });
  const meStarted = me.id ? started(me) : true;
  const byTrack = ALL_TRACKS.map((t) => ({
    key: t.id,
    label: t.name,
    n: members.filter((m) => m.track === t.id).length,
    href: `/tracks/${t.id}`,
  }))
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
  const noTrack = members.filter((m) => !m.track).length;
  const gaps = gapRows(skills, members);

  const upcoming = sessions.filter(
    (s) => s.status === "open" && isUpcoming(s, now),
  );
  const held = sessions.filter(
    (s) => s.status === "open" && hasStarted(s, now),
  );
  const signups = held.reduce((n, s) => n + s.people.length, 0);
  const attended = held.reduce(
    (n, s) => n + s.people.filter((p) => p.attended).length,
    0,
  );

  const approved = evidence.filter((e) => e.status === "approved").length;
  const pending = evidence.filter((e) => e.status === "pending").length;

  // เกรดของวิชาที่ผูกกับทักษะ รวมรหัสของวิชาเดียวกันต่างหลักสูตรเข้าด้วยกัน
  const courseGroups = new Map<string, string[]>();
  skills
    .flatMap((s) => s.courses ?? [])
    .forEach((code) => {
      const c = courseByCode(code);
      if (c)
        courseGroups.set(courseName(c), [
          ...new Set([...(courseGroups.get(courseName(c)) ?? []), c.code]),
        ]);
    });
  const gradeRows = seesGrades
    ? [...courseGroups].map(([name, codes]) => {
        const all = Object.values(grades).flatMap((g) =>
          codes.map((c) => g[c]).filter(Boolean),
        );
        return {
          name,
          codes,
          n: all.length,
          bands: BANDS.map((b) => ({
            ...b,
            n: all.filter((g) => b.grades.includes(g)).length,
          })),
        };
      })
    : [];

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ภาพรวมแล็บ</h1>
            <p className="bignum">
              <strong>{begun.length}</strong> จาก {total} คน ระบุระดับทักษะแล้ว
            </p>
            <p className="lede">
              {lowCoverage && begun.length
                ? `กราฟทักษะในหน้านี้คิดจาก ${begun.length} คนนี้เท่านั้น ยังบอกภาพของทั้งแล็บไม่ได้ จนกว่าจะมีคนระบุระดับมากขึ้น`
                : "ตัวเลขทั้งหมดเป็นยอดรวม ไม่มีชื่อคนและไม่จัดอันดับ"}
            </p>
          </div>
        </div>
        {me.id && !meStarted ? (
          <Link className="btn btn--primary" href={`/members/${me.id}?edit=1`}>
            ระบุระดับของฉัน
          </Link>
        ) : null}
      </section>

      {/* ยังไม่มีสมาชิกระบุระดับ: ไม่วาดกราฟเปล่า บอกครั้งเดียวว่าจะมีอะไรและเริ่มจากตรงไหน */}
      {begun.length === 0 ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีข้อมูลระดับทักษะ</h3>
            <p>
              กราฟระดับทักษะของทั้งแล็บ กราฟรายสัปดาห์ และตารางแยกตามชั้นปี
              จะแสดงเมื่อมีสมาชิกระบุระดับทักษะของตัวเอง ระบุได้ที่หน้าโปรไฟล์ ปุ่มแก้ไขทักษะ
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className="card" aria-labelledby="d-basics">
            <CardHead title="ระดับทักษะพื้นฐาน" id="d-basics">
              <span className="count">{begun.length} คน</span>
            </CardHead>
            <DistLegend />
            <Distribution skills={BASICS} members={begun} />
            <p className="hint">
              คิดจากสมาชิก {begun.length} คนที่ระบุระดับแล้ว ตัวเลขในแถบคือจำนวนคน
              ขวาสุดคือคนที่ทำได้เองหรือสอนได้ และจำนวนที่กรรมการรับรองแล้วในนั้น
              ดูรายข้อและเกณฑ์ที่หน้า <Link href="/basics">พื้นฐาน</Link>
            </p>
          </section>

          <section className="card" aria-labelledby="d-time">
            <CardHead title={`ทักษะที่เพิ่มขึ้นใน ${WEEKS} สัปดาห์ล่าสุด`} id="d-time">
              <span className="count">{gained}</span>
            </CardHead>
            {log.ready && gained === 0 ? (
              <p className="dash">
                ยังไม่มีการเปลี่ยนระดับทักษะในช่วงนี้ กราฟจะแสดงเมื่อมีสมาชิกปรับระดับ
                มาเรียนรอบสอน หรือได้รับการรับรองผลงาน
              </p>
            ) : log.ready ? (
              <>
                <ul className="legend dist-legend">
                  <li>
                    <span className="dist__key dist__seg--1" />
                    สมาชิกระบุเอง
                  </li>
                  <li>
                    <span className="dist__key dist__seg--2" />
                    มาเรียนรอบสอน
                  </li>
                  <li>
                    <span className="dist__key dist__seg--3" />
                    กรรมการรับรองผลงาน
                  </li>
                </ul>
                <div
                  className="wk"
                  role="img"
                  aria-label={`จำนวนครั้งที่ระดับทักษะเพิ่มขึ้นต่อสัปดาห์ ${weeks.map((w) => `สัปดาห์ของ ${dateParts(w.start).short} ${w.total} ครั้ง`).join(" ")}`}
                >
                  {weeks.map((w) => (
                    <div key={w.start} className="wk__col">
                      <span className="wk__n">{w.total || ""}</span>
                      <span className="wk__track">
                        <span
                          className="wk__bar"
                          style={{ blockSize: `${(100 * w.total) / weekMax}%` }}
                        >
                          {w.review ? (
                            <i
                              className="dist__seg--3"
                              style={{ flexGrow: w.review }}
                            />
                          ) : null}
                          {w.session ? (
                            <i
                              className="dist__seg--2"
                              style={{ flexGrow: w.session }}
                            />
                          ) : null}
                          {w.self ? (
                            <i
                              className="dist__seg--1"
                              style={{ flexGrow: w.self }}
                            />
                          ) : null}
                        </span>
                      </span>
                      <span className="wk__x">{dateParts(w.start).short}</span>
                    </div>
                  ))}
                </div>
                <p className="hint">
                  นับทุกครั้งที่ระดับของทักษะหนึ่งเพิ่มขึ้นหนึ่งขั้นหรือมากกว่า แต่ละแท่งคือหนึ่งสัปดาห์
                  เริ่มวันจันทร์ เริ่มเก็บประวัติตั้งแต่วันที่เปิดใช้ส่วนนี้ ก่อนหน้านั้นไม่มีข้อมูล
                </p>
              </>
            ) : (
              <p className="dash">
                ยังไม่ได้เปิดการเก็บประวัติ กรรมการต้องรัน
                0012_catalog_roles_calendar_projects.sql ใน Supabase ก่อน
              </p>
            )}
          </section>

          {/* ชั้นปีที่มีคนตอบน้อยจะได้ช่องเต็มทุกช่อง (เช่น 1 จาก 1) ซึ่งอ่านผิดได้ว่าทั้งชั้นปีทำได้ จึงแสดงเฉพาะชั้นปีที่ข้อมูลพอ */}
          {heatYears.length ? (
            <section className="card" aria-labelledby="d-heat">
              <CardHead title="พื้นฐานแยกตามชั้นปี" id="d-heat" />
              <p className="hint">
                แต่ละช่องคือจำนวนคนที่ทำได้เองหรือสอนได้ จากสมาชิกในชั้นปีนั้นที่ระบุระดับแล้ว
                ช่องยิ่งเข้มยิ่งมีสัดส่วนมาก แสดงเฉพาะชั้นปีที่มีคนระบุระดับอย่างน้อย 3 คน
                และไม่น้อยกว่า 30% ของชั้นปี
              </p>
              <div
                className="heat-wrap"
                role="region"
                aria-label="ตารางพื้นฐานตามชั้นปี"
                tabIndex={0}
              >
                <table className="heat">
                  <thead>
                    <tr>
                      <th scope="col">ทักษะ</th>
                      {heatYears.map((y) => (
                        <th key={y} scope="col">
                          {y}
                          <span className="heat__sub">
                            {begun.filter((m) => m.year === y).length} คน
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {BASICS.map((s) => (
                      <tr key={s.id}>
                        <th scope="row">{s.name}</th>
                        {heatYears.map((y) => {
                          const group = begun.filter((m) => m.year === y);
                          const n = group.filter(
                            (m) => level(m, s.id) >= 2,
                          ).length;
                          if (!group.length)
                            return (
                              <td
                                key={y}
                                className="heat__cell heat__cell--none"
                              >
                                <span aria-hidden="true">-</span>
                                <span className="visually-hidden">
                                  ยังไม่มีข้อมูล
                                </span>
                              </td>
                            );
                          const pct = Math.round((100 * n) / group.length);
                          // ครึ่งล่างใช้โทนอ่อน (ตัวหนังสือเข้ม) ครึ่งบนใช้โทนเข้ม (ตัวหนังสือขาว) ข้ามช่วงกลางที่ตัวหนังสืออ่านยากทั้งสองสี
                          const mix =
                            pct < 50 ? pct * 0.7 : 65 + (pct - 50) * 0.7;
                          return (
                            <td
                              key={y}
                              className={`heat__cell${pct >= 50 ? " is-dark" : ""}`}
                              style={{ "--heat": mix } as CSSProperties}
                            >
                              {n}/{group.length}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}

      <Columns
        cards={[
          {
            key: "gap",
            // รายการนี้เรียงเป็นตารางราวสามช่องต่อแถว
            weight: gaps.length
              ? 2 + Math.ceil(Math.min(gaps.length, 8) / 3) * 1.8
              : 2,
            node: (
              <section className="card" aria-labelledby="d-gap">
                <CardHead title="อยากเรียน เทียบกับ สอนได้" id="d-gap">
                  <GapLegend />
                </CardHead>
                {gaps.length ? (
                  <>
                    <GapList rows={gaps.slice(0, 8)} />
                    <p className="hint">
                      เรียงจากเรื่องที่ขาดผู้สอนมากที่สุด เรื่องที่มีผู้สอนได้ เปิดรอบได้ที่หน้า{" "}
                      <Link href="/sessions">รอบสอน</Link>
                    </p>
                  </>
                ) : (
                  <p className="dash">ยังไม่มีสมาชิกเลือกเรื่องที่อยากเรียน</p>
                )}
              </section>
            ),
          },
          {
            key: "year",
            weight: 1 + byYear.length * 0.8,
            node: (
              <section className="card" aria-labelledby="d-year">
                <CardHead title="ระบุระดับแล้ว แยกตามชั้นปี" id="d-year" />
                <Bars rows={byYear} total={total} />
              </section>
            ),
          },
          {
            key: "track",
            weight: 1.6 + byTrack.length * 0.8,
            node: (
              <section className="card" aria-labelledby="d-track">
                <CardHead title="สายที่สนใจ" id="d-track" />
                {byTrack.length ? (
                  <Bars rows={byTrack} total={total} />
                ) : (
                  <p className="dash">ยังไม่มีสมาชิกเลือกสาย</p>
                )}
                {noTrack ? (
                  <p className="hint">ยังไม่ได้เลือกสาย {noTrack} คน</p>
                ) : null}
              </section>
            ),
          },
        ]}
      />

      {begun.length ? (
        <section className="card" aria-labelledby="d-special">
          <CardHead title="ระดับทักษะเฉพาะทาง" id="d-special">
            <span className="count">{begun.length} คน</span>
          </CardHead>
          <DistLegend />
          <Distribution skills={SPECIALS} members={begun} />
        </section>
      ) : null}

      <div className="duo">
        <section className="card" aria-labelledby="d-sess">
          <CardHead title="รอบสอน" id="d-sess" />
          {upcoming.length + held.length === 0 ? (
            <p className="dash">
              ยังไม่มีรอบสอนที่กำลังจะมา และยังไม่มีรอบที่สอนไปใน 60 วันนี้{" "}
              <Link href="/sessions">เปิดรอบสอน</Link>
            </p>
          ) : (
            <dl className="facts">
              <div>
                <dt>กำลังจะมา</dt>
                <dd>{upcoming.length} รอบ</dd>
              </div>
              <div>
                <dt>สอนไปแล้วใน 60 วัน</dt>
                <dd>{held.length} รอบ</dd>
              </div>
              <div>
                <dt>ลงชื่อรวม</dt>
                <dd>{signups} ครั้ง</dd>
              </div>
              <div>
                <dt>มาเรียนจริง</dt>
                <dd>
                  {attended} ครั้ง
                  {signups
                    ? ` (${Math.round((100 * attended) / signups)}%)`
                    : ""}
                </dd>
              </div>
            </dl>
          )}
        </section>
        <section className="card" aria-labelledby="d-ev">
          <CardHead title="ผลงานที่ส่งให้กรรมการตรวจ" id="d-ev" />
          {approved + pending === 0 ? (
            <p className="dash">
              ยังไม่มีผลงานที่ส่งให้กรรมการตรวจ ส่งได้จากหน้า{" "}
              <Link href="/basics">พื้นฐาน</Link> และแผนที่ทักษะของแต่ละสาย
            </p>
          ) : (
            <dl className="facts">
              <div>
                <dt>กรรมการรับรองแล้ว</dt>
                <dd>{approved} ชิ้น</dd>
              </div>
              {reviews ? (
                <div>
                  <dt>รอตรวจ</dt>
                  <dd>
                    {pending} ชิ้น{" "}
                    {pending ? (
                      <Link href="/manage/reviews">ไปตรวจ</Link>
                    ) : null}
                  </dd>
                </div>
              ) : null}
            </dl>
          )}
        </section>
      </div>

      {seesGrades ? (
        <section className="card" aria-labelledby="d-grade">
          <CardHead title="เกรดในวิชาที่ผูกกับทักษะ" id="d-grade" />
          <p className="hint">
            เห็นเฉพาะกรรมการและผู้ที่มีสิทธิ์ดูเกรด นับจากเกรดที่สมาชิกนำเข้าเอง วิชาที่มีไม่ถึง{" "}
            {MIN_GRADES} คนไม่แสดง เพื่อไม่ให้ระบุตัวเจ้าของเกรดได้
          </p>
          <ul className="legend dist-legend">
            {BANDS.map((b) => (
              <li key={b.key}>
                <span className={`dist__key grade__seg--${b.key}`} />
                {b.label}
              </li>
            ))}
          </ul>
          {gradeRows.some((r) => r.n >= MIN_GRADES) ? (
            <ul className="dist-list">
              {gradeRows
                .filter((r) => r.n >= MIN_GRADES)
                .map((r) => (
                  <li key={r.name} className="dist">
                    <Link
                      className="dist__name"
                      href={`/courses/${r.codes[0]}`}
                    >
                      {r.name}
                    </Link>
                    <span
                      className="dist__bar"
                      role="img"
                      aria-label={`${r.name}: ${r.bands.map((b) => `${b.label} ${b.n} คน`).join(" ")}`}
                    >
                      {r.bands.map((b) =>
                        b.n ? (
                          <span
                            key={b.key}
                            className={`dist__seg grade__seg--${b.key}`}
                            style={{ flexGrow: b.n }}
                            title={`${b.label} ${b.n} คน`}
                          >
                            {b.n / r.n >= 0.07 ? b.n : null}
                          </span>
                        ) : null,
                      )}
                    </span>
                    <span className="dist__sum">{r.n} คน</span>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="dash">ยังไม่มีวิชาไหนที่มีเกรดถึง {MIN_GRADES} คน</p>
          )}
          {gradeRows.some((r) => r.n < MIN_GRADES) ? (
            <p className="hint">
              อีก {gradeRows.filter((r) => r.n < MIN_GRADES).length} วิชายังมีไม่ถึง{" "}
              {MIN_GRADES} คน
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
