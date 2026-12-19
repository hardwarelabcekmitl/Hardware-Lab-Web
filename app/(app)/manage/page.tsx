import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { CommitteeOnly } from "@/components/committee-only";
import { Icon } from "@/components/icons";
import { Thai } from "@/components/thai";
import { CardHead } from "@/components/ui";
import { getMember, isCommittee } from "@/lib/auth";
import { can, type Perm } from "@/lib/permissions";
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
  // เข้าหน้านี้ได้ด้วยสิทธิ์ tab.manage (0020)
  if (!member || !can(member.perms, "tab.manage"))
    return (
      <CommitteeOnly
        title="ไม่มีสิทธิ์เข้าหน้านี้"
        text="หน้าจัดการแล็บใช้ได้เฉพาะกรรมการ และสมาชิกที่ได้รับสิทธิ์ ถ้าต้องใช้ ติดต่อกรรมการแล็บ"
      />
    );
  // กรรมการเห็นทุกการ์ด คนอื่นเห็นเฉพาะการ์ดของงานที่มีสิทธิ์ (0022)
  const committee = isCommittee(member);
  const has = (p: Perm) => can(member.perms, p);
  const any = (
    [
      "members.manage",
      "reviews.all",
      "posts.manage",
      "events.manage",
      "games.manage",
      "inventory.manage",
      "catalog.edit",
      "export",
    ] as Perm[]
  ).some(has);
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
    [...people, ...hidden].map((p) => [p.id, p.profile]),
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
            <p className="lede">
              {committee ? (
                `สำหรับกรรมการแล็บ สมาชิก ${members.length} คน`
              ) : any ? (
                "งานที่คุณจัดการได้ตามสิทธิ์ที่ได้รับจากกรรมการแล็บ"
              ) : (
                <Thai>
                  ยังไม่มีงาน ที่คุณจัดการได้ ในหน้านี้ งานแต่ละอย่าง ต้องได้รับสิทธิ์ ของงานนั้น
                  จากกรรมการแล็บ
                </Thai>
              )}
            </p>
          </div>
        </div>
      </section>

      <div className={committee ? "duo" : "stack"}>
        <div className="stack">
          {committee ? (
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
          ) : null}

          {has("export") ? (
            <section className="card" aria-labelledby="export-title">
              <CardHead title="ดาวน์โหลดข้อมูล" id="export-title" />
              <p>ไฟล์ CSV สำหรับทำรายงาน เปิดใน Excel หรือ Google Sheets ได้</p>
              <ul className="export-list">
                {EXPORTS.map((e) => (
                  <li key={e.kind}>
                    {/* ดาวน์โหลดไฟล์ ไม่ใช่เปลี่ยนหน้า จึงใช้ <a> ธรรมดา */}
                    <a
                      className="more-link"
                      href={`/manage/export/${e.kind}`}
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
          ) : null}
        </div>
        <div className="stack">
          {has("members.manage") ? (
            <section className="card">
              <CardHead title="สมาชิกและสิทธิ์">
                <Link className="btn" href="/manage/members">
                  จัดการรายชื่อ
                </Link>
              </CardHead>
              <p>รับสมาชิกใหม่ แก้ชั้นปี ซ่อนการ์ดจากหน้าสาธารณะ และนำสมาชิกออก</p>
            </section>
          ) : null}
          {committee ? (
            <section className="card">
              <CardHead title="Role และสิทธิ์">
                <Link className="btn" href="/manage/roles">
                  จัดการ role
                </Link>
              </CardHead>
              <p>แต่งตั้งหรือถอดกรรมการ สร้าง role อื่น และเลือกสิทธิ์ให้สมาชิก</p>
            </section>
          ) : null}
          {has("reviews.all") ? (
            <section className="card">
              <CardHead title="ตรวจผลงาน">
                <span className="count">{waiting.length}</span>
                <Link className="btn" href="/manage/reviews">
                  ไปตรวจ
                </Link>
              </CardHead>
              <p>
                {waiting.length
                  ? `มีผลงาน ${waiting.length} ชิ้นรอตรวจ เมื่อผ่าน ระดับทักษะของเจ้าของผลงานจะปรับขึ้นอัตโนมัติ`
                  : "ยังไม่มีผลงานรอตรวจ สมาชิกส่งผลงานได้จากแผนที่ทักษะของแต่ละสาย และจากหน้าพื้นฐาน"}
              </p>
            </section>
          ) : null}
          {has("inventory.manage") ? (
            <section className="card">
              <CardHead title="อุปกรณ์ห้อง 503">
                <Link className="btn" href="/manage/inventory">
                  จัดการทะเบียน
                </Link>
              </CardHead>
              <p>
                เพิ่มและแก้รายการอุปกรณ์ นำเข้าทะเบียนจากไฟล์ ตั้งตำแหน่งจัดเก็บ
                และตั้งจำนวนวันที่ยืมได้ การอนุมัติการยืมและการรับคืนทำที่หน้ารายการยืมคืน
              </p>
            </section>
          ) : null}
          {has("posts.manage") ? (
            <section className="card">
              <CardHead title="โพสต์หน้าแล็บ">
                <Link className="btn" href="/manage/posts">
                  จัดการโพสต์
                </Link>
              </CardHead>
              <p>
                เพิ่มกิจกรรม ผลงาน และรางวัลพร้อมรูป โพสต์ชนิดรางวัลขึ้นใน Hall of Fame
                ของหน้าแรก
              </p>
            </section>
          ) : null}
          {has("events.manage") ? (
            <section className="card">
              <CardHead title="อีเวนต์รับสมัคร">
                <Link className="btn" href="/manage/events">
                  จัดการอีเวนต์
                </Link>
              </CardHead>
              <p>
                สร้างอีเวนต์ที่เปิดรับสมัคร เช่น รับสมาชิกใหม่ หรือค่าย พร้อมฟอร์มสมัคร
                และดาวน์โหลดใบสมัครเป็นไฟล์ Excel
              </p>
            </section>
          ) : null}
          {has("games.manage") ? (
            <section className="card">
              <CardHead title="คลังบอร์ดเกม">
                <Link className="btn" href="/manage/games">
                  จัดการบอร์ดเกม
                </Link>
              </CardHead>
              <p>
                เพิ่มและแก้บอร์ดเกมของแล็บ พร้อมรูปกล่อง จำนวนผู้เล่น และเวลาเล่น
                หน้าบอร์ดเกมเปิดดูได้โดยไม่ต้องเข้าสู่ระบบ และมี QR ให้พิมพ์
              </p>
            </section>
          ) : null}
          {has("catalog.edit") ? (
            <section className="card">
              <CardHead title="ทักษะ รายปี และแผนที่">
                <Link className="btn" href="/manage/catalog">
                  แก้รายการ
                </Link>
              </CardHead>
              <p>
                ตอนนี้มีพื้นฐาน {BASICS.length} ข้อ ทักษะทั้งหมด {skills.length} ข้อ และ{" "}
                {ALL_TRACKS.length} สาย แก้ชื่อ วิธีตรวจ ทักษะของแต่ละปี
                และแผนที่ของแต่ละสายได้
              </p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
