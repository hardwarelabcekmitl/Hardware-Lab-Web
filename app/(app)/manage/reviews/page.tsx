import type { Metadata } from "next";
import { NeedPerm } from "@/components/committee-only";
import { can, PERMS } from "@/lib/permissions";
import { canReview, getMember, isReviewer } from "@/lib/auth";
import { getEvidence } from "@/lib/evidence";
import { ReviewsClient } from "./reviews-client";

export const metadata: Metadata = { title: "ตรวจผลงาน" };

// กรรมการตรวจผลงานที่สมาชิกส่งมาประเมินระดับทักษะ หัวหน้าสายตรวจได้เฉพาะหัวข้อในสายของตัวเอง
export default async function ReviewsPage() {
  const member = await getMember();
  if (!member || !isReviewer(member)) return <NeedPerm label={PERMS["reviews.all"]} />;
  const [{ items: waiting, error }, { items: all }] = await Promise.all([
    getEvidence({ status: "pending" }),
    getEvidence(),
  ]);
  const mine = (e: { target: string }) => canReview(member, e.target);
  const done = all
    .filter((e) => e.status !== "pending" && mine(e))
    .slice(0, 30);
  return (
    <ReviewsClient
      waiting={[...waiting].filter(mine).reverse()}
      done={done}
      me={member.personId}
      committee={can(member.perms, "reviews.all")}
      leadTracks={member.leadTracks}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0010_skill_evidence.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
