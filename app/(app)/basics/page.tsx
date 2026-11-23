import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, LevelPill, Ring, Stub } from "@/components/ui";
import { BASICS, basicsDone, level } from "@/lib/derive";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "พื้นฐาน" };

// พื้นฐาน = ขีดบนของตัว T: เรื่องที่ทุกคนในแล็บควรทำได้เอง
export default async function BasicsPage() {
  const { members, me: user } = await getRoster();
  const total = Math.max(members.length, 1);

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>พื้นฐาน</h1>
              <p className="lede">เรื่องที่ทุกคนในแล็บควรทำได้เอง ก่อนไปต่อสายที่สนใจ</p>
            </div>
          </div>
          <Ring n={basicsDone(user)} total={BASICS.length} label="ของฉัน" />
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
                    <span className="skill__title">{s.name}</span>
                    <span className="skill__note">
                      {s.verify ? `วิธีตรวจ: ${s.verify}` : "ยังไม่ได้เขียนวิธีตรวจ"}
                    </span>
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
                    <LevelPill lv={level(user, s.id)} />
                  </span>
                </li>
              );
            })}
          </ul>
          <Stub>รายการนี้เป็นตัวอย่าง 6 ข้อ รอรายการจริงและวิธีตรวจจากกรรมการแล็บ</Stub>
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
