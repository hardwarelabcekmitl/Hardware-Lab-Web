import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { getSkillHistory } from "@/lib/skill-log";
import { dateParts } from "@/lib/thai-date";
import { addSampleProfile } from "@/lib/dev-sample";
import Link from "next/link";
import { redirect } from "next/navigation";
import { memberById } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getPublicData } from "@/lib/public-data";
import { getRoster } from "@/lib/roster";
import { MemberProfile } from "./member-profile";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { members } = await getRoster();
  return { title: memberById(members, id)?.nick ?? "ไม่พบสมาชิก" };
}

export default async function MemberPage({ params, searchParams }: Props) {
  const { id } = await params;
  const [{ members, meId, hidden }, { people }, evidence, viewer] =
    await Promise.all([
      getRoster(),
      getPublicData(),
      getEvidence({ person: id }),
      getMember(),
    ]);
  const committee = isCommittee(viewer);
  const member = memberById(members, id);
  const publicPerson = (await addSampleProfile(people)).find(
    (p) => p.id === id,
  );
  const person = publicPerson ?? hidden.find((p) => p.id === id);
  const sp = await searchParams;
  if (!member) {
    // ลิงก์เก่าก่อน 0015 ใช้ slug ของการ์ด (/members/y4-iq) ส่งต่อไปที่เลข id
    const old = [...people, ...hidden].find(
      (p) => p.legacySlug === id || p.slug === id,
    );
    if (old && memberById(members, old.id)) redirect(`/members/${old.id}`);
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่พบสมาชิกคนนี้</h3>
          <p>ลิงก์อาจจะเก่า หรือคนนี้ไม่ได้อยู่ในรายชื่อแล้ว</p>
          <Link className="btn" href="/members">
            กลับไปหน้ารายชื่อ
          </Link>
        </div>
      </section>
    );
  }
  const mine = member.id === meId;
  // ประวัติการเปลี่ยนระดับ เห็นเฉพาะกรรมการและเจ้าของโปรไฟล์
  const history =
    committee || mine
      ? (await getSkillHistory(member.id)).map((h) => ({
          ...h,
          when: dateParts(h.at).short,
        }))
      : [];
  // /members/<id>?edit=1 เปิดหน้าต่างแก้ไขทักษะทันที ?profile=1 เปิดหน้าต่างแก้โปรไฟล์
  return (
    <MemberProfile
      key={member.id}
      member={member}
      mine={mine}
      autoEdit={mine && sp.edit === "1"}
      autoProfile={mine && sp.profile === "1"}
      isPublic={Boolean(publicPerson)}
      profile={person?.profile}
      evidence={evidence.items}
      committee={committee}
      history={history}
      cardPhoto={person?.profile?.photo ? undefined : person?.image}
    />
  );
}
