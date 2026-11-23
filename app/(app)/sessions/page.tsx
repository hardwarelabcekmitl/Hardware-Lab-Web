import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import {
  CardHead,
  GapLegend,
  GapList,
  SessionRow,
  Stub,
} from "@/components/ui";
import { SESSIONS } from "@/lib/data";
import { gapRows } from "@/lib/derive";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "รอบสอน" };

export default async function SessionsPage() {
  const { members } = await getRoster();
  // เรื่องที่ควรเปิดรอบ = มีคนอยากเรียน และมีคนในแล็บสอนได้อย่างน้อยหนึ่งคน
  const ready = gapRows(members).filter((r) => r.teach > 0);

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>รอบสอน</h1>
              <p className="lede">รุ่นพี่เปิดรอบสอนลงมือทำ น้องจองที่นั่งได้</p>
            </div>
          </div>
          <button className="btn btn--primary" type="button" disabled>
            <Icon name="calendar" />
            เปิดรอบสอน
          </button>
        </section>

        <section className="card">
          <CardHead title="กำลังจะมา">
            <span className="count">{SESSIONS.length}</span>
          </CardHead>
          {SESSIONS.length ? (
            <ul className="skills">
              {SESSIONS.map((s) => (
                <SessionRow key={s.id} session={s} />
              ))}
            </ul>
          ) : (
            <p className="dash">ยังไม่มีรอบสอน</p>
          )}
          <Stub>ปุ่มเปิดรอบสอนและการจองที่นั่งยังไม่ได้ทำ</Stub>
        </section>
      </div>

      <aside className="card side" aria-labelledby="ready-title">
        <CardHead title="เรื่องที่ควรเปิดรอบ" id="ready-title">
          <GapLegend />
        </CardHead>
        <GapList rows={ready.slice(0, 6)} />
      </aside>
    </>
  );
}
