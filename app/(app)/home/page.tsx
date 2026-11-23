import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  Avatar,
  CardHead,
  GapLegend,
  GapList,
  LevelPill,
  MoreLink,
  Ring,
} from "@/components/ui";
import { SessionCard } from "@/components/session-card";
import { getMember } from "@/lib/auth";
import { isUpcoming } from "@/lib/session-format";
import { getSessions } from "@/lib/sessions";
import { BASICS, basicsDone, gapRows, level, trackName } from "@/lib/derive";
import { getRoster } from "@/lib/roster";
import { NAV } from "@/lib/nav";

export const metadata: Metadata = { title: "หน้าแรก" };

export default async function HomePage() {
  const [{ members, me: user }, member, { items, now }] = await Promise.all([
    getRoster(),
    getMember(),
    getSessions(),
  ]);
  const missing = BASICS.filter((s) => level(user, s.id) < 2);
  const upcoming = items
    .filter((s) => s.status === "open" && isUpcoming(s, now))
    .slice(0, 3);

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
                <span className="chip">{trackName(user.track)}</span>
              </div>
            </div>
          </div>
          <Ring n={basicsDone(user)} total={BASICS.length} label="พื้นฐาน" />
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

        <div className="duo">
          <section className="card">
            <CardHead title="พื้นฐานที่ยังขาด">
              <MoreLink href="/basics">ดูทั้งหมด</MoreLink>
            </CardHead>
            {missing.length ? (
              <ul className="skills">
                {missing.map((s) => (
                  <li key={s.id} className="skill">
                    <span>{s.name}</span>
                    <span className="skill__end">
                      <LevelPill lv={level(user, s.id)} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash">ครบทุกข้อแล้ว</p>
            )}
          </section>
          <section className="card">
            <CardHead title="รอบสอนที่กำลังจะมา">
              <MoreLink href="/sessions">ดูทั้งหมด</MoreLink>
            </CardHead>
            {upcoming.length ? (
              <ul className="sess-list">
                {upcoming.map((s) => (
                  <SessionCard
                    key={s.id}
                    s={s}
                    committee={member?.role === "committee"}
                    now={now}
                    compact
                  />
                ))}
              </ul>
            ) : (
              <p className="dash">ยังไม่มีรอบสอน</p>
            )}
          </section>
        </div>

        <section className="card">
          <CardHead title="ไปที่" />
          <div className="tiles">
            {NAV.filter((n) => n.id !== "home").map((n) => (
              <Link key={n.id} className="tile" href={n.href}>
                <Icon name={n.icon} />
                <span className="tile__name">{n.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <aside className="card side" aria-labelledby="gap-title">
        <CardHead title="เรื่องที่คนอยากเรียน" id="gap-title">
          <GapLegend />
        </CardHead>
        <GapList rows={gapRows(members).slice(0, 5)} />
      </aside>
    </>
  );
}
