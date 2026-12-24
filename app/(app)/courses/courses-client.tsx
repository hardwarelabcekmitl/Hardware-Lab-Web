"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import {
  CURRICULA,
  courseName,
  type Course,
  type CurriculumId,
  type Grade,
} from "@/lib/courses";

// รายวิชา: กรองตามหลักสูตร ปีในแผนการเรียน และค้นหาชื่อหรือรหัส
export function CoursesClient({
  courses,
  counts,
  grades,
  committee,
}: {
  courses: Course[];
  counts: Record<string, number>;
  grades: Record<string, Grade>;
  committee: boolean;
}) {
  const [cur, setCur] = useState<CurriculumId>("ce69");
  const [year, setYear] = useState("");
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const list = useMemo(
    () =>
      courses
        .filter((c) => c.in[cur])
        .filter(
          (c) =>
            !year ||
            (year === "none"
              ? !c.in[cur]?.year
              : String(c.in[cur]?.year) === year),
        )
        .filter(
          (c) =>
            !query ||
            c.code.includes(query) ||
            c.th.toLowerCase().includes(query) ||
            c.en.toLowerCase().includes(query),
        )
        .sort(
          (a, b) =>
            (a.in[cur]?.year ?? 9) - (b.in[cur]?.year ?? 9) ||
            (a.in[cur]?.term ?? 9) - (b.in[cur]?.term ?? 9) ||
            a.code.localeCompare(b.code),
        ),
    [courses, cur, year, query],
  );
  const mine = Object.keys(grades).length;
  // list เรียงตามปีและเทอมแล้ว กลุ่มจึงเรียงตามแผนการเรียน
  const groups = new Map<string, Course[]>();
  for (const c of list) {
    const at = c.in[cur]!;
    const term = at.year ? `ปี ${at.year} เทอม ${at.term}` : "วิชาเลือก";
    groups.set(term, [...(groups.get(term) ?? []), c]);
  }

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>วิชา</h1>
            <p className="lede">
              รายวิชาจากเล่มหลักสูตรของภาค
              รุ่นพี่วางลิงก์แหล่งเรียนรู้และเล่าประสบการณ์ไว้ให้รุ่นน้องได้
            </p>
          </div>
        </div>
        <Link className="btn btn--primary" href="/grades">
          <Icon name="upload" />
          {mine ? `เกรดของฉัน ${mine} วิชา` : "นำเข้าเกรดจาก transcript"}
        </Link>
      </section>

      <section className="card" aria-labelledby="course-list">
        <div className="card__head">
          <h2 id="course-list">รายวิชา</h2>
          <span className="count">{list.length}</span>
        </div>
        <div className="filterbar">
          <div className="seg" role="radiogroup" aria-label="หลักสูตร">
            {CURRICULA.map((c) => (
              <label key={c.id} className="seg__opt">
                <input
                  type="radio"
                  name="cur"
                  checked={cur === c.id}
                  onChange={() => setCur(c.id)}
                />
                <span>{c.short}</span>
              </label>
            ))}
          </div>
          <label className="pick">
            <span className="visually-hidden">ปีในแผนการเรียน</span>
            <select
              className="select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="">ทุกปี</option>
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>
                  ปี {y}
                </option>
              ))}
              <option value="none">วิชาเลือก</option>
            </select>
            <Icon name="chevron" />
          </label>
          <label className="searchbox">
            <Icon name="search" />
            <span className="visually-hidden">ค้นหาวิชา</span>
            <input
              type="search"
              placeholder="ชื่อวิชาหรือรหัส"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>
        <p className="hint">{CURRICULA.find((c) => c.id === cur)!.name}</p>

        {list.length ? (
          [...groups].map(([term, rows]) => (
            <section key={term} className="course-term" aria-label={term}>
              <h3>{term}</h3>
              <ul className="course-list">
                {rows.map((c) => (
                  <li key={c.code}>
                    <Link className="course-row" href={`/courses/${c.code}`}>
                      <span className="course-row__code">{c.code}</span>
                      <span className="course-row__name">
                        <span className="course-row__th">{courseName(c)}</span>
                        <span className="course-row__en">{c.th}</span>
                      </span>
                      {/* ข้อมูลประกอบเป็นตัวอักษรธรรมดา เก็บป้ายไว้ให้เกรดอย่างเดียว ไม่ให้ทุกแถวเต็มไปด้วยป้าย */}
                      <span className="course-row__meta">
                        <span>{c.credits} หน่วยกิต</span>
                        {counts[c.code] ? (
                          <span className="course-row__chat">
                            <Icon name="chat" className="icon--sm" />
                            {counts[c.code]}
                            <span className="visually-hidden">
                              {" "}
                              ข้อความในห้องคุย
                            </span>
                          </span>
                        ) : null}
                        {grades[c.code] ? (
                          <span className="chip chip--grade">
                            เกรด {grades[c.code]}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="dash">ไม่พบวิชาที่ตรงกับตัวกรอง</p>
        )}
        {committee ? (
          <p className="hint">กรรมการ: เปิดวิชาเพื่อดูเกรดของสมาชิกในวิชานั้น</p>
        ) : null}
      </section>
    </div>
  );
}
