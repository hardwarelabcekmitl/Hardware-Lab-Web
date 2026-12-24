import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, Ring, Stub } from "@/components/ui";
import { LEVELS } from "@/lib/data";
import { basicsDone, basicsOf, level, verifiedState } from "@/lib/derive";
import { getRoster } from "@/lib/roster";
import { getEvidence } from "@/lib/evidence";
import { getGuides } from "@/lib/guides";

export const metadata: Metadata = { title: "พื้นฐาน" };

// พื้นฐาน = ขีดบนของตัว T: เรื่องที่ทุกคนในแล็บควรทำได้เอง วางเป็นสี่ช่องตามระดับของฉัน
export default async function BasicsPage() {
  const [
    { members, me: user, meId },
    evidence,
    guides,
  ] = await Promise.all([
    getRoster(),
    getEvidence({ prefix: "skill:" }),
    getGuides(),
  ]);
  // จำนวนคู่มือของแต่ละทักษะ
  const guideCount = (id: string) =>
    guides.items.filter((g) => g.about === `skill:${id}`).length;
  const { skills } = await getCatalog();
  const BASICS = basicsOf(skills);
  const mine = meId ? evidence.items.filter((e) => e.person === meId) : [];
  const total = Math.max(members.length, 1);

  // การ์ดของหนึ่งเรื่อง กดได้ทั้งใบ ส่งผลงาน ห้องคุย และวิชาที่สอนอยู่ในหน้าของเรื่องนั้น
  const slip = (s: (typeof BASICS)[number]) => {
    const lv = level(user, s.id);
    const last = mine.find((e) => e.target === `skill:${s.id}`); // เรียงใหม่สุดก่อน
    const teachers = members.filter((m) => level(m, s.id) === 3).length;
    const guideN = guideCount(s.id);
    const ok = verifiedState(user, s.id);
    return (
      <li key={s.id} className="slip">
        <h3>
          <Link className="slip__link" href={`/skills/${s.id}`}>
            {s.name}
          </Link>
        </h3>
        {lv >= 2 || (last && last.status !== "approved") ? (
          <p className="slip__state">
            {lv >= 2 ? (
              <span className={ok ? "lvsrc lvsrc--ok" : "lvsrc"}>
                {ok ? "รับรองแล้ว" : "ระบุเอง"}
              </span>
            ) : null}
            {last && last.status !== "approved" ? (
              <span className={`slip__ev slip__ev--${last.status}`}>
                <Icon
                  name={last.status === "pending" ? "clock" : "x"}
                  className="icon--sm"
                />
                {last.status === "pending" ? "ผลงานรอตรวจ" : "ผลงานยังไม่ผ่าน"}
              </span>
            ) : null}
          </p>
        ) : null}
        <p className="slip__note">{s.verify ?? "ยังไม่ได้เขียนวิธีตรวจ"}</p>
        <p className="slip__foot">
          <Link
            className="chip chip--teach chip--link"
            href={`/members?skill=${s.id}&rel=teach`}
            aria-label={`${s.name} สอนได้ ${teachers} คน ดูรายชื่อ`}
          >
            <Icon name="cap" className="icon--sm" />
            สอนได้ {teachers} คน
          </Link>
          {guideN ? (
            <Link
              className="chip chip--link"
              href={`/guides?about=skill:${s.id}`}
            >
              <Icon name="book" className="icon--sm" />
              คู่มือ {guideN}
            </Link>
          ) : null}
          {meId && !ok && last?.status !== "pending" ? (
            <Link className="chip chip--link" href={`/skills/${s.id}#sk-mine`}>
              <Icon name="upload" className="icon--sm" />
              ส่งผลงาน
            </Link>
          ) : null}
        </p>
      </li>
    );
  };

  return (
      <div className="stack stack--full">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>พื้นฐาน</h1>
              <p className="lede">
                เรื่องที่สมาชิกทุกคนควรทำได้เอง ก่อนเรียนต่อในสายที่สนใจ
                ส่งผลงานให้กรรมการตรวจ เพื่อรับรองระดับ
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

        <div className="lvboard">
          {LEVELS.map((name, i) => {
            const list = BASICS.filter((s) => level(user, s.id) === i);
            return (
              <section key={name} className="lvcol" aria-labelledby={`lv-${i}`}>
                <h2 id={`lv-${i}`} className={`lvcol__h lvcol__h--${i}`}>
                  {name}
                  <span className="count">{list.length}</span>
                </h2>
                {list.length ? (
                  <ul className="lvcol__list">{list.map(slip)}</ul>
                ) : (
                  <p className="lvcol__none">ยังไม่มีเรื่องในช่องนี้</p>
                )}
              </section>
            );
          })}
        </div>
        <Stub>ร่างแรก 11 ข้อ รอกรรมการแล็บตรวจและปรับ</Stub>

        <section className="card" aria-labelledby="lab-title">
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
        </section>
      </div>
  );
}
