import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { SkillMapView } from "@/components/skill-map";
import { CardHead, PersonRow } from "@/components/ui";
import { TRACK_SKILLS } from "@/lib/data";
import { BASICS, basicsDone, byNick, trackById } from "@/lib/derive";
import { SKILL_MAPS } from "@/lib/roadmaps";
import { getRoster } from "@/lib/roster";
import { getMember } from "@/lib/auth";
import { getEvidence } from "@/lib/evidence";
import { getNotes, groupByTarget } from "@/lib/notes";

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
  const map = SKILL_MAPS[track.id];
  const [{ members, me, meId }, member, notes, evidence] = await Promise.all([
    getRoster(),
    getMember(),
    getNotes(`track:${track.id}:`),
    getEvidence({ prefix: `track:${track.id}:` }),
  ]);
  const mine = meId ? evidence.items.filter((e) => e.person === meId) : [];
  const people = members.filter((m) => m.track === track.id).sort(byNick);

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>{track.name}</h1>
            <div className="chips">
              <span className="chip">{track.group}</span>
              {info ? (
                <span className="chip">{info.skills.length} ทักษะ</span>
              ) : null}
            </div>
          </div>
        </div>
        <Link className="btn" href={`/members?track=${track.id}`}>
          <Icon name="users" />
          ดูสมาชิกสายนี้
        </Link>
      </section>

      <section className="card" aria-labelledby="map-title">
        <CardHead title="แผนที่ทักษะ" id="map-title" />
        {map ? (
          <>
            <SkillMapView
              map={map}
              basicsDone={basicsDone(me)}
              basicsTotal={BASICS.length}
              track={track.id}
              notes={groupByTarget(notes)}
              mine={mine}
              canSubmit={Boolean(meId)}
              viewer={{
                userId: member?.userId ?? "",
                committee: member?.role === "committee",
              }}
            />
            {info ? (
              <p className="hint">
                ที่มาของทักษะ: {info.source} ลำดับและเส้นเชื่อมจัดตาม roadmap ต้นทาง
                รอกรรมการแล็บตรวจ
              </p>
            ) : null}
          </>
        ) : (
          <div className="empty">
            <h3>สายนี้ยังไม่มีแผนที่ทักษะ</h3>
            <p>
              ยังไม่ได้ใส่ทักษะของสายนี้ ตอนนี้มีแผนที่ 6 สายในกลุ่ม Hardware และ
              Infrastructure
            </p>
            <Link className="btn" href="/tracks/embedded">
              ดูตัวอย่างสาย Embedded
            </Link>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="who-title">
        <CardHead title="คนที่สนใจสายนี้" id="who-title">
          <span className="count">{people.length}</span>
        </CardHead>
        {people.length ? (
          <ul className="people people--grid">
            {people.map((p) => (
              <PersonRow key={p.id} member={p} />
            ))}
          </ul>
        ) : (
          <p className="side__none">
            ยังไม่มีใครเลือกสายนี้ สมาชิกจะเลือกสายได้ในโปรไฟล์ของตัวเอง (ยังไม่ได้ทำหน้าจอนี้)
          </p>
        )}
      </section>
    </div>
  );
}
