import type { Metadata } from "next";
import { addSampleProfile } from "@/lib/dev-sample";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar, CardHead } from "@/components/ui";
import { getEvidence } from "@/lib/evidence";
import { EVIDENCE_LEVEL, targetHref, targetLabel } from "@/lib/evidence-format";
import { PROJECT_KIND } from "@/lib/project-format";
import { getProjects } from "@/lib/projects";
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
  const catalog = await getCatalog();
  const doneProjects = (await getProjects()).items.filter(
    (p) => p.status === "done",
  );
  const works = (await addSampleProfile(people))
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

      {doneProjects.length + works.length + certified.length === 0 ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีผลงาน</h3>
            <p>
              หน้านี้รวมงานของแล็บที่เสร็จแล้ว ผลงานที่สมาชิกใส่ในโปรไฟล์
              และทักษะที่กรรมการรับรอง เพิ่มผลงานของตัวเองได้ที่ปุ่มเพิ่มผลงานในโปรไฟล์
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className="card" aria-labelledby="done-title">
            <CardHead title="งานของแล็บที่เสร็จแล้ว" id="done-title">
              <span className="count">{doneProjects.length}</span>
            </CardHead>
            {doneProjects.length ? (
              <ul className="show-list">
                {doneProjects.map((p) => (
                  <li key={p.id} className="show">
                    <span className="show__who">{PROJECT_KIND[p.kind]}</span>
                    <div className="show__main">
                      <p className="show__title">
                        <Link href={`/projects/${p.id}`}>{p.title}</Link>
                      </p>
                      {p.summary ? (
                        <p className="show__detail">{p.summary}</p>
                      ) : null}
                      <p className="show__detail">
                        ทีม:{" "}
                        {[p.lead, ...p.people.map((x) => x.slug)]
                          .map((slug) => byId.get(slug)?.nick ?? slug)
                          .join(", ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash">
                ยังไม่มีงานที่เสร็จ งานที่เปลี่ยนสถานะเป็นเสร็จแล้วในหน้า{" "}
                <Link href="/projects">งาน</Link> จะแสดงที่นี่
              </p>
            )}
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
                ยังไม่มีสมาชิกเพิ่มผลงาน เพิ่มได้ที่หน้าโปรไฟล์ของตัวเอง ปุ่มแก้ไขโปรไฟล์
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
                      {targetLabel(catalog, e.target)} (
                      {EVIDENCE_LEVEL[e.level]})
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
        </>
      )}
    </div>
  );
}
