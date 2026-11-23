import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar, CardHead } from "@/components/ui";
import { getEvidence } from "@/lib/evidence";
import { EVIDENCE_LEVEL, targetHref, targetLabel } from "@/lib/evidence-format";
import { getPublicData } from "@/lib/public-data";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "ผลงาน" };

// ผลงานของสมาชิกรวมไว้ที่เดียว มาจากสองที่ ไม่ต้องกรอกซ้ำ
// 1. ผลงานในโปรไฟล์ที่เจ้าของเขียนเอง (ตาราง profiles ซึ่งแสดงในหน้าสาธารณะอยู่แล้ว)
// 2. ผลงานที่กรรมการรับรองแล้ว (ตาราง skill_evidence สถานะผ่าน) เห็นเฉพาะคนในแล็บ
export default async function ShowcasePage() {
  const [{ people }, { members, meId }, { items }] = await Promise.all([
    getPublicData(),
    getRoster(),
    getEvidence({ status: "approved" }),
  ]);
  const byId = new Map(members.map((m) => [m.id, m]));
  const works = people
    .flatMap((p) =>
      (p.profile?.works ?? []).map((w, i) => ({
        ...w,
        slug: p.slug,
        key: `${p.slug}-${i}`,
      })),
    )
    .sort((a, b) => b.year.localeCompare(a.year));
  const certified = items.slice(0, 40);

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ผลงาน</h1>
            <p className="lede">
              ผลงานที่สมาชิกใส่ในโปรไฟล์ และผลงานที่กรรมการรับรองแล้ว
            </p>
          </div>
        </div>
        {meId ? (
          <Link className="btn btn--primary" href={`/members/${meId}`}>
            <Icon name="pencil" />
            เพิ่มผลงานในโปรไฟล์
          </Link>
        ) : null}
      </section>

      <section className="card" aria-labelledby="works-title">
        <CardHead title="ผลงานในโปรไฟล์" id="works-title">
          <span className="count">{works.length}</span>
        </CardHead>
        {works.length ? (
          <ul className="show-list">
            {works.map((w) => {
              const m = byId.get(w.slug);
              return (
                <li key={w.key} className="show">
                  <Link className="show__who" href={`/members/${w.slug}`}>
                    {m ? <Avatar member={m} /> : null}
                    <span>{m?.nick ?? w.slug}</span>
                  </Link>
                  <div className="show__main">
                    <p className="show__title">
                      {w.url ? (
                        <a
                          href={w.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {w.title}
                        </a>
                      ) : (
                        w.title
                      )}
                      {w.year ? (
                        <span className="show__year">{w.year}</span>
                      ) : null}
                    </p>
                    {w.detail ? (
                      <p className="show__detail">{w.detail}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dash">
            ยังไม่มีใครใส่ผลงาน เพิ่มได้ที่หน้าโปรไฟล์ของตัวเอง ปุ่มแก้ไขโปรไฟล์
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="cert-all-title">
        <CardHead title="กรรมการรับรองล่าสุด" id="cert-all-title">
          <span className="count">{certified.length}</span>
        </CardHead>
        {certified.length ? (
          <ul className="cert-list">
            {certified.map((e) => (
              <li key={e.id} className="cert">
                <Icon name="check" className="icon--sm" />
                <Link className="cert__name" href={`/members/${e.person}`}>
                  {byId.get(e.person)?.nick ?? e.person}
                </Link>
                <Link className="cert__level" href={targetHref(e.target)}>
                  {targetLabel(e.target)} ({EVIDENCE_LEVEL[e.level]})
                </Link>
                <a
                  className="more-link cert__work"
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  ดูผลงาน
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dash">ยังไม่มีผลงานที่ผ่านการตรวจ</p>
        )}
      </section>
    </div>
  );
}
