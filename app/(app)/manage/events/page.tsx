import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import Link from "next/link";
import { NeedPerm } from "@/components/committee-only";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { isAccepting } from "@/lib/open-event-format";
import { getAdminEvents } from "@/lib/open-events";
import { closesLabel } from "@/lib/public-events";

export const metadata: Metadata = { title: "อีเวนต์" };

// รายการอีเวนต์ที่เปิดรับสมัครทั้งหมด รวมร่างและที่ปิดรับแล้ว สำหรับกรรมการ
// คนนอกเห็นที่หน้า /events (lib/public-events.ts)
export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage")) return <NeedPerm label={PERMS["events.manage"]} />;
  const { deleted } = await searchParams;
  const { items, error } = await getAdminEvents();

  return (
    <div className="stack stack--full">
      <section className="card">
        <CardHead page title="อีเวนต์รับสมัคร">
          <Link className="btn btn--primary" href="/manage/events/new">
            <Icon name="plus" />
            สร้างอีเวนต์
          </Link>
        </CardHead>
        <p className="lede">
          อีเวนต์ที่แสดงบนหน้าเว็บและยังเปิดรับ จะอยู่ในหน้าอีเวนต์ของหน้าแล็บ
          อีเวนต์ที่รับเฉพาะนักศึกษา KMITL ผู้สมัครต้องเข้าสู่ระบบก่อน ใบสมัครดาวน์โหลดเป็นไฟล์ Excel ได้
        </p>
        {deleted ? (
          <p className="form__ok" role="status">
            ลบอีเวนต์แล้ว
          </p>
        ) : null}
        {error ? (
          <p className="form__error">
            โหลดรายการไม่ได้: {error} (รัน 0016_open_events.sql แล้วหรือยัง)
          </p>
        ) : null}
      </section>

      <section className="card">
        {items.length ? (
          <ul className="post-list">
            {items.map((e) => {
              const closes = closesLabel(e.closesAt);
              return (
                <li key={e.id}>
                  <Link className="post-row" href={`/manage/events/${e.id}`}>
                    <span className="post-row__thumb">
                      {e.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.cover} alt="" loading="lazy" />
                      ) : (
                        <Icon name="calendar" />
                      )}
                    </span>
                    <span className="post-row__main">
                      <span className="post-row__title">{e.title}</span>
                      <span className="chips">
                        {!e.isPublic ? (
                          <span className="chip chip--want">ร่าง</span>
                        ) : isAccepting(e) ? (
                          <span className="chip chip--teach">เปิดรับ</span>
                        ) : (
                          <span className="chip">ปิดรับแล้ว</span>
                        )}
                        <span className="chip">ใบสมัคร {e.responses}</span>
                        {e.kmitlOnly ? <span className="chip">เฉพาะ KMITL</span> : null}
                        {closes ? <span className="chip">{closes}</span> : null}
                      </span>
                    </span>
                    <Icon name="chevron" className="post-row__go" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty">
            <h3>ยังไม่มีอีเวนต์</h3>
            <p>สร้างได้ที่ปุ่ม สร้างอีเวนต์ ใส่รูปปก รายละเอียด และช่องในฟอร์มสมัคร</p>
          </div>
        )}
      </section>
    </div>
  );
}
