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

// หน้าของกรรมการแล็บ: ทางไปงานของกรรมการแต่ละอย่าง และภาพรวมว่าสมาชิกใช้เว็บถึงไหน
const EXPORTS = [
  { kind: "members", label: "สมาชิกและระดับทักษะ" },
  { kind: "sessions", label: "รอบสอนและการมาเรียน" },
  { kind: "evidence", label: "ผลงานที่ส่งตรวจ" },
  { kind: "projects", label: "งานของแล็บ" },
];

type Task = {
  show: boolean;
  href: string;
  name: string;
  sub: string;
  badge?: string;
};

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
  // กรรมการเห็นทุกงาน คนอื่นเห็นเฉพาะงานที่มีสิทธิ์ (0022)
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

  // งานแต่ละหมวด งานที่ไม่มีสิทธิ์ไม่แสดง หมวดที่ไม่เหลืองานก็ไม่แสดง
  const groups = [
    {
      title: "สมาชิก",
      tasks: [
        {
          show: has("reviews.all"),
          href: "/manage/reviews",
          name: "ตรวจผลงาน",
          sub: waiting.length
            ? "ผลงานที่ผ่านจะปรับระดับทักษะให้อัตโนมัติ"
            : "ยังไม่มีผลงานรอตรวจ",
          badge: waiting.length ? `${waiting.length} รอตรวจ` : "",
        },
        {
          show: has("members.manage"),
          href: "/manage/members",
          name: "รายชื่อสมาชิก",
          sub: "รับสมาชิกใหม่ แก้ชั้นปี ซ่อนการ์ด นำออก",
        },
        {
          show: committee,
          href: "/manage/roles",
          name: "Role และสิทธิ์",
          sub: "แต่งตั้งกรรมการ และเลือกสิทธิ์ให้สมาชิก",
        },
      ],
    },
    {
      title: "หน้าสาธารณะ",
      tasks: [
        {
          show: has("posts.manage"),
          href: "/manage/posts",
          name: "โพสต์หน้าแล็บ",
          sub: "กิจกรรม ผลงาน และรางวัล",
        },
        {
          show: has("events.manage"),
          href: "/manage/events",
          name: "อีเวนต์รับสมัคร",
          sub: "ฟอร์มสมัคร และดาวน์โหลดใบสมัคร",
        },
        {
          show: has("games.manage"),
          href: "/manage/games",
          name: "คลังบอร์ดเกม",
          sub: "รายการเกม และ QR สำหรับพิมพ์",
        },
      ],
    },
    {
      title: "ในแล็บ",
      tasks: [
        {
          show: has("inventory.manage"),
          href: "/manage/inventory",
          name: "อุปกรณ์ห้อง 503",
          sub: "ทะเบียน ตำแหน่งจัดเก็บ และจำนวนวันที่ยืมได้",
        },
        {
          show: has("catalog.edit"),
          href: "/manage/catalog",
          name: "ทักษะ รายปี และแผนที่",
          sub: `พื้นฐาน ${BASICS.length} ข้อ ทักษะ ${skills.length} ข้อ ${ALL_TRACKS.length} สาย`,
        },
      ],
    },
  ]
    .map((g) => ({
      title: g.title,
      tasks: (g.tasks as Task[]).filter((t) => t.show),
    }))
    .filter((g) => g.tasks.length);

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
          {groups.map(({ title, tasks }) => (
            <section key={title} className="card" aria-label={title}>
              <CardHead title={title} />
              <ul className="rows">
                {tasks.map((t) => (
                  <li key={t.href}>
                    <Link className="rowlink rowlink--plain" href={t.href}>
                      <span className="rowlink__text">
                        <span className="rowlink__name">{t.name}</span>
                        <span className="rowlink__sub">{t.sub}</span>
                      </span>
                      {t.badge ? <span className="count">{t.badge}</span> : null}
                      <Icon name="arrow" className="icon--sm rowlink__go" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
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
      </div>
    </div>
  );
}
