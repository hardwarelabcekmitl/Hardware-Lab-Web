import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { SkillMapView } from "@/components/skill-map";
import { Avatar, CardHead, PersonRow } from "@/components/ui";
import { basicsOf, basicsDone, byNick, trackById } from "@/lib/derive";
import { getRoster } from "@/lib/roster";
import { canReview, getMember, isCommittee } from "@/lib/auth";
import { getTrackLeads } from "@/lib/leads";
import { getEvidence } from "@/lib/evidence";
import { getNotes, groupByTarget } from "@/lib/notes";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: trackById(slug)?.name ?? "ไม่พบสาย" };
}

export default async function TrackPage({ params }: Props) {
  const { slug } = await params;
  const track = trackById(slug);
  if (!track) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบสายนี้</h3>
          <p>ลิงก์อาจจะเก่า</p>
          <Link className="btn" href="/tracks">
            กลับไปหน้าสาย
          </Link>
        </div>
      </section>
    );
  }
  const catalog = await getCatalog();
  const map = catalog.maps[track.id];
  const [{ members, me, meId }, member, notes, evidence, allLeads] =
    await Promise.all([
      getRoster(),
      getMember(),
      getNotes(`track:${track.id}:`),
      getEvidence({ prefix: `track:${track.id}:` }),
      getTrackLeads(),
    ]);
  const leads = (allLeads[track.id] ?? [])
    .map((slug) => members.find((m) => m.id === slug))
    .filter((m): m is (typeof members)[number] => Boolean(m));
  // กรรมการ หรือหัวหน้าสายของสายนี้: ตรวจผลงานและแก้แผนที่ได้
  const manages = canReview(member, `track:${track.id}:x`);
  const waiting = manages
    ? evidence.items.filter((e) => e.status === "pending" && e.person !== meId)
        .length
    : 0;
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
              {map ? (
                <span className="chip">{map.nodes.length - 1} ทักษะ</span>
              ) : null}
            </div>
          </div>
        </div>
        <Link className="btn" href={`/members?track=${track.id}`}>
          <Icon name="users" />
          ดูสมาชิกสายนี้
        </Link>
      </section>

      {manages ? (
        <section className="card manage-bar" aria-label="สำหรับคนดูแลสายนี้">
          <p>
            คุณดูแลสายนี้
            {waiting ? ` มีผลงาน ${waiting} ชิ้นรอตรวจ` : " ยังไม่มีผลงานรอตรวจ"}
          </p>
          <span className="manage-bar__acts">
            <Link className="btn" href="/manage/reviews">
              ตรวจผลงาน
            </Link>
            <Link
              className="btn"
              href={`/manage/catalog?tab=maps&track=${track.id}`}
            >
              <Icon name="pencil" />
              แก้แผนที่
            </Link>
          </span>
        </section>
      ) : null}

      <section className="card" aria-labelledby="map-title">
        <CardHead title="แผนที่ทักษะ" id="map-title" />
        {map ? (
          <>
            <SkillMapView
              map={map}
              basicsDone={basicsDone(catalog.skills, me)}
              basicsTotal={basicsOf(catalog.skills).length}
              track={track.id}
              notes={groupByTarget(notes)}
              mine={mine}
              canSubmit={Boolean(meId)}
              viewer={{
                userId: member?.userId ?? "",
                committee: isCommittee(member),
              }}
            />
            <p className="hint">
              ที่มาของทักษะ: {map.source} หัวข้อและลำดับเป็นร่างแรก รอกรรมการแล็บตรวจ
            </p>
          </>
        ) : (
          <div className="empty">
            <h3>สายนี้ยังไม่มีแผนที่ทักษะ</h3>
            <p>ยังไม่ได้ใส่ทักษะของสายนี้</p>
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
        {leads.length ? (
          <p className="track-leads">
            <span className="track-leads__label">หัวหน้าสาย</span>
            {leads.map((m) => (
              <Link
                key={m.id}
                className="track-leads__who"
                href={`/members/${m.id}`}
              >
                <Avatar member={m} />
                {m.nick}
              </Link>
            ))}
            <span className="hint">ตรวจผลงานของสายนี้ และถามเรื่องในสายนี้ได้</span>
          </p>
        ) : null}
        {people.length ? (
          <ul className="people people--grid">
            {people.map((p) => (
              <PersonRow key={p.id} member={p} />
            ))}
          </ul>
        ) : (
          <p className="side__none">
            ยังไม่มีสมาชิกเลือกสายนี้ เลือกสายได้ที่หน้าโปรไฟล์ของตัวเอง ปุ่มแก้ไขโปรไฟล์
          </p>
        )}
      </section>
    </div>
  );
}
