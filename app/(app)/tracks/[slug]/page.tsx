import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, PersonRow, Stub } from "@/components/ui";
import { TRACK_SKILLS } from "@/lib/data";
import { byNick, trackById } from "@/lib/derive";
import { getRoster } from "@/lib/roster";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: trackById(slug)?.name ?? "ไม่เจอสาย" };
}

export default async function TrackPage({ params }: Props) {
  const { slug } = await params;
  const track = trackById(slug);
  if (!track) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่เจอสายนี้</h3>
          <p>ลิงก์อาจจะเก่า</p>
          <Link className="btn" href="/tracks">
            กลับไปหน้าสาย
          </Link>
        </div>
      </section>
    );
  }
  const info = TRACK_SKILLS[track.id];
  const { members } = await getRoster();
  const people = members.filter((m) => m.track === track.id).sort(byNick);

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>{track.name}</h1>
              <div className="chips">
                <span className="chip">{track.group}</span>
              </div>
            </div>
          </div>
          <Link className="btn" href={`/members?track=${track.id}`}>
            <Icon name="users" />
            ดูสมาชิกสายนี้
          </Link>
        </section>

        <section className="card">
          <CardHead title="ทักษะของสายนี้">
            {info && <span className="count">{info.skills.length}</span>}
          </CardHead>
          {info ? (
            <>
              <ul className="skills">
                {info.skills.map((s) => (
                  <li key={s} className="skill">
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <p className="hint">ที่มา: {info.source}</p>
            </>
          ) : (
            <p className="dash">ยังไม่ได้ใส่ทักษะของสายนี้</p>
          )}
          <Stub>ทักษะรายสายยังไม่ได้ต่อกับโปรไฟล์ สมาชิกยังตั้งระดับของทักษะเหล่านี้ไม่ได้</Stub>
        </section>
      </div>

      <aside className="card side" aria-labelledby="who-title">
        <CardHead title="คนที่สนใจสายนี้" id="who-title">
          <span className="count">{people.length}</span>
        </CardHead>
        {people.length ? (
          <ul className="people">
            {people.map((p) => (
              <PersonRow key={p.id} member={p} />
            ))}
          </ul>
        ) : (
          <p className="side__none">ยังไม่มีใครเลือกสายนี้</p>
        )}
      </aside>
    </>
  );
}
