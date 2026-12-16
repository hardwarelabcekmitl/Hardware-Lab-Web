import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { NotesThread } from "@/components/notes-thread";
import { Avatar, CardHead } from "@/components/ui";
import { getMember, isCommittee } from "@/lib/auth";
import {
  CURRICULA,
  GRADE_POINT,
  courseByCode,
  courseName,
} from "@/lib/courses";
import { getAllGradesForCommittee, getMyGrades } from "@/lib/grades";
import { getNotes } from "@/lib/notes";
import { getRoster } from "@/lib/roster";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const c = courseByCode(code);
  return { title: c ? courseName(c) : "ไม่พบวิชา" };
}

// วิชาหนึ่งวิชา: อยู่หลักสูตรไหน ปีไหน ลิงก์แหล่งเรียนรู้และความเห็นของรุ่นพี่ และ (กรรมการ) ใครได้เกรดเท่าไร
export default async function CoursePage({ params }: Props) {
  const { code } = await params;
  const course = courseByCode(code);
  if (!course) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบวิชานี้</h3>
          <p>รหัสวิชาอาจไม่อยู่ในหลักสูตรทั้งสามเล่ม</p>
          <Link className="btn" href="/courses">
            กลับไปรายวิชา
          </Link>
        </div>
      </section>
    );
  }
  const [member, notes, mine, all, { members }] = await Promise.all([
    getMember(),
    getNotes(`course:${code}`),
    getMyGrades(),
    getAllGradesForCommittee(),
    getRoster(),
  ]);
  const committee = isCommittee(member);
  const ranked = committee
    ? members
        .map((m) => ({ m, g: all[m.id]?.[code] }))
        .filter((r) => r.g)
        .sort(
          (a, b) =>
            (GRADE_POINT[b.g!] ?? -1) - (GRADE_POINT[a.g!] ?? -1) ||
            a.m.nick.localeCompare(b.m.nick, "th"),
        )
    : [];

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <p className="hint course-code">{course.code}</p>
            <h1>{courseName(course)}</h1>
            <p className="lede">{course.th}</p>
            <div className="chips">
              <span className="chip">{course.credits} หน่วยกิต</span>
              <span className="chip">บรรยาย-ปฏิบัติ-ศึกษาเอง {course.hours}</span>
              {mine[code] ? (
                <span className="chip chip--grade">เกรดของฉัน {mine[code]}</span>
              ) : null}
            </div>
          </div>
        </div>
        <Link className="btn" href="/courses">
          <Icon name="book" />
          รายวิชาทั้งหมด
        </Link>
      </section>

      <div className="duo">
        <section className="card" aria-labelledby="in-title">
          <CardHead title="อยู่ในหลักสูตร" id="in-title" />
          <ul className="skills">
            {CURRICULA.filter((c) => course.in[c.id]).map((c) => {
              const at = course.in[c.id]!;
              return (
                <li key={c.id} className="skill skill--tall">
                  <span>
                    <span className="skill__title">{c.name}</span>
                    <span className="skill__note">{at.group}</span>
                  </span>
                  <span className="skill__end">
                    <span className="chip">
                      {at.year ? `ปี ${at.year} เทอม ${at.term}` : "วิชาเลือก"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {committee ? (
          <section className="card" aria-labelledby="who-title">
            <CardHead title="สมาชิกที่เรียนวิชานี้" id="who-title">
              <span className="count">{ranked.length}</span>
            </CardHead>
            {ranked.length ? (
              <ul className="people">
                {ranked.map(({ m, g }) => (
                  <li key={m.id}>
                    <Link className="person" href={`/members/${m.id}`}>
                      <Avatar member={m} />
                      <span>
                        <span className="person__name">{m.nick}</span>
                        <span className="person__meta">{m.year}</span>
                      </span>
                      <span className="chip chip--grade person__grade">
                        {g}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="side__none">ยังไม่มีใครนำเข้าเกรดวิชานี้</p>
            )}
            <p className="hint">เห็นเฉพาะกรรมการ สมาชิกทั่วไปเห็นแค่เกรดของตัวเอง</p>
          </section>
        ) : null}
      </div>

      <section className="card" aria-labelledby="notes-title">
        <CardHead title="ห้องคุยของวิชานี้" id="notes-title" />
        <NotesThread
          channel={courseName(course)}
          target={`course:${code}`}
          notes={notes}
          viewer={{ userId: member?.userId ?? "", committee }}
        />
      </section>
    </div>
  );
}
