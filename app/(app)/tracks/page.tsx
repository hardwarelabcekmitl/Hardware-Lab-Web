import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { TRACK_GROUPS } from "@/lib/data";
import { trackName } from "@/lib/derive";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "สาย" };

// สาย = ขาของตัว T: สายอาชีพที่สมาชิกเลือกต่อยอดหลังมีพื้นฐาน
export default async function TracksPage() {
  const { maps } = await getCatalog();
  const { members, me: user } = await getRoster();

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>สาย</h1>
            <p className="lede">เลือกสายที่สนใจ แล้วดูแผนที่ว่าควรเรียนอะไรก่อนหลัง</p>
          </div>
        </div>
        <span className="chip">
          {user.track
            ? `สายของฉัน: ${trackName(user.track)}`
            : "ยังไม่ได้เลือกสายของฉัน"}
        </span>
      </section>

      {TRACK_GROUPS.map((g) => (
        <section key={g.name} className="card">
          <CardHead title={g.name}>
            <span className="count">{g.tracks.length}</span>
          </CardHead>
          <div className="tiles">
            {g.tracks.map((t) => {
              const people = members.filter((m) => m.track === t.id).length;
              // ไม่นับโหนด "พื้นฐานของแล็บ" ซึ่งเป็นจุดเริ่มของทุกสาย
              const n = (maps[t.id]?.nodes.length ?? 1) - 1;
              return (
                <Link
                  key={t.id}
                  className="tile tile--track"
                  href={`/tracks/${t.id}`}
                >
                  <span className="tile__name">{t.name}</span>
                  <span className="tile__meta">
                    {maps[t.id] ? (
                      <>
                        <Icon name="branch" className="icon--sm" />
                        แผนที่ {n} ทักษะ
                      </>
                    ) : (
                      "ยังไม่มีแผนที่"
                    )}
                  </span>
                  <span className="tile__meta">
                    <Icon name="users" className="icon--sm" />
                    {people} คนสนใจ
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
