import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { CommitteeOnly } from "@/components/committee-only";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { YEARS } from "@/lib/data";
import { ALL_TRACKS, basicsOf, basicsDone } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getAllGradesForCommittee } from "@/lib/grades";
import { hasProfile } from "@/lib/profiles";
import { getPublicData } from "@/lib/public-data";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "จัดการแล็บ" };

// หน้าของกรรมการแล็บ: ภาพรวมว่าสมาชิกใช้เว็บถึงไหน และทางไปงานของกรรมการแต่ละอย่าง
const EXPORTS = [
  { kind: "members", label: "สมาชิกและระดับทักษะ" },
  { kind: "sessions", label: "รอบสอนและการมาเรียน" },
  { kind: "evidence", label: "ผลงานที่ส่งตรวจ" },
  { kind: "projects", label: "งานของแล็บ" },
];

export default async function AdminPage() {
  const member = await getMember();
  if (member?.role !== "committee") return <CommitteeOnly />;
  const [{ members, hidden }, { people }, { items: waiting }, grades] =
    await Promise.all([
      getRoster(),
      getPublicData(),
      getEvidence({ status: "pending" }),
      getAllGradesForCommittee(),
    ]);
  const total = Math.max(members.length, 1);
  const { skills } = await getCatalog();
  const BASICS = basicsOf(skills);
  const profileOf = new Map(
    [...people, ...hidden].map((p) => [p.slug, p.profile]),
  );

  // สมาชิกใช้เว็บถึงไหนแล้ว นับจากข้อมูลที่แต่ละคนกรอกเอง
  const started = members.filter((m) => Object.keys(m.skills).length > 0);
  const usage = [
    { label: "ระบุระดับทักษะแล้ว", n: started.length },
    { label: "เลือกสายแล้ว", n: members.filter((m) => m.track).length },
    {
      label: "เขียนโปรไฟล์แล้ว",
      n: members.filter(
        (m) => profileOf.get(m.id) && hasProfile(profileOf.get(m.id)!),
      ).length,
    },
    { label: "นำเข้าเกรดแล้ว", n: members.filter((m) => grades[m.id]).length },
    {
      label: `พื้นฐานครบ ${BASICS.length} ข้อ`,
      n: members.filter((m) => basicsDone(skills, m) === BASICS.length).length,
    },
  ];
  const idle = members.filter((m) => Object.keys(m.skills).length === 0);

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>จัดการแล็บ</h1>
            <p className="lede">สำหรับกรรมการแล็บ สมาชิก {members.length} คน</p>
          </div>
        </div>
      </section>

      <div className="duo">
        <div className="stack">
          <section className="card" aria-labelledby="usage-title">
            <CardHead title="สมาชิกใช้เว็บถึงไหน" id="usage-title" />
            <ul className="gap-list">
              {usage.map((u) => (
                <li key={u.label}>
                  <div className="gap gap--static">
                    <span className="gap__name">{u.label}</span>
                    <span className="gap__row">
                      <Icon name="check" className="icon--sm ico-teach" />
                      <span className="gap__bar gap__bar--teach">
                        <i
                          style={{
                            width: `${Math.round((100 * u.n) / total)}%`,
                          }}
                        />
                      </span>
                      <span className="gap__n">{u.n}</span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {idle.length ? (
              <details className="idle">
                <summary>ยังไม่ได้เริ่ม {idle.length} คน</summary>
                {YEARS.map((y) => {
                  const list = idle.filter((m) => m.year === y);
                  return list.length ? (
                    <p key={y} className="idle__year">
                      <span className="idle__label">{y}</span>
                      {list.map((m, i) => (
                        <span key={m.id}>
                          {i ? ", " : ""}
                          <Link href={`/members/${m.id}`}>{m.nick}</Link>
                        </span>
                      ))}
                    </p>
                  ) : null;
                })}
              </details>
            ) : null}
          </section>

          <section className="card" aria-labelledby="export-title">
            <CardHead title="ดาวน์โหลดข้อมูล" id="export-title" />
            <p>ไฟล์ CSV สำหรับทำรายงาน เปิดใน Excel หรือ Google Sheets ได้</p>
            <ul className="export-list">
              {EXPORTS.map((e) => (
                <li key={e.kind}>
                  {/* ดาวน์โหลดไฟล์ ไม่ใช่เปลี่ยนหน้า จึงใช้ <a> ธรรมดา */}
                  <a
                    className="more-link"
                    href={`/admin/export/${e.kind}`}
                    download
                  >
                    <Icon name="download" className="icon--sm" />
                    {e.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="hint">
              ไฟล์สมาชิกมีรหัสนักศึกษา เก็บและส่งต่อเท่าที่จำเป็น ไม่มีอีเมลและไม่มีเกรด
            </p>
          </section>
        </div>
        <div className="stack">
          <section className="card">
            <CardHead title="สมาชิกและสิทธิ์">
              <Link className="btn" href="/admin/members">
                จัดการรายชื่อ
              </Link>
            </CardHead>
            <p>
              รับสมาชิกใหม่ แต่งตั้งหรือถอดกรรมการ แก้ชั้นปี ซ่อนการ์ดจากหน้าสาธารณะ
              และนำสมาชิกออก กรรมการทุกคนทำได้
            </p>
          </section>
          <section className="card">
            <CardHead title="ตรวจผลงาน">
              <span className="count">{waiting.length}</span>
              <Link className="btn" href="/admin/reviews">
                ไปตรวจ
              </Link>
            </CardHead>
            <p>
              {waiting.length
                ? `มีผลงาน ${waiting.length} ชิ้นรอตรวจ เมื่อผ่าน ระดับทักษะของเจ้าของผลงานจะปรับขึ้นอัตโนมัติ`
                : "ยังไม่มีผลงานรอตรวจ สมาชิกส่งผลงานได้จากแผนที่ทักษะของแต่ละสาย และจากหน้าพื้นฐาน"}
            </p>
          </section>
          <section className="card">
            <CardHead title="โพสต์หน้าแล็บ">
              <Link className="btn" href="/admin/posts">
                จัดการโพสต์
              </Link>
            </CardHead>
            <p>
              เพิ่มกิจกรรม ผลงาน และรางวัลพร้อมรูป โพสต์ชนิดรางวัลขึ้นใน Hall of Fame
              ของหน้าแรก
            </p>
          </section>
          <section className="card">
            <CardHead title="ทักษะ รายปี และแผนที่">
              <Link className="btn" href="/admin/catalog">
                แก้รายการ
              </Link>
            </CardHead>
            <p>
              ตอนนี้มีพื้นฐาน {BASICS.length} ข้อ ทักษะทั้งหมด {skills.length} ข้อ และ{" "}
              {ALL_TRACKS.length} สาย แก้ชื่อ วิธีตรวจ ทักษะของแต่ละปี
              และแผนที่ของแต่ละสายได้
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
