import type { Metadata } from "next";
import Link from "next/link";
import { ME_ID } from "@/lib/data";
import { memberById } from "@/lib/derive";
import { MemberProfile } from "./member-profile";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: memberById(id)?.nick ?? "ไม่เจอสมาชิก" };
}

export default async function MemberPage({ params, searchParams }: Props) {
  const { id } = await params;
  const member = memberById(id);
  if (!member) {
    return (
      <section className="card stack--full">
        <div className="empty">
          <h3>ไม่เจอสมาชิกคนนี้</h3>
          <p>ลิงก์อาจจะเก่า หรือคนนี้ไม่ได้อยู่ในรายชื่อแล้ว</p>
          <Link className="btn" href="/members">
            กลับไปหน้ารายชื่อ
          </Link>
        </div>
      </section>
    );
  }
  const mine = member.id === ME_ID;
  // /members/m01?edit=1 เปิดหน้าต่างแก้ไขทักษะทันที
  return <MemberProfile key={member.id} member={member} mine={mine} autoEdit={mine && (await searchParams).edit === "1"} />;
}
