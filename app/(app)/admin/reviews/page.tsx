import type { Metadata } from "next";
import { CommitteeOnly } from "@/components/committee-only";
import { getMember } from "@/lib/auth";
import { getEvidence } from "@/lib/evidence";
import { ReviewsClient } from "./reviews-client";

export const metadata: Metadata = { title: "ตรวจผลงาน" };

// กรรมการตรวจผลงานที่สมาชิกส่งมาประเมินระดับทักษะ
export default async function ReviewsPage() {
  const member = await getMember();
  if (member?.role !== "committee") return <CommitteeOnly />;
  const [{ items: waiting, error }, { items: all }] = await Promise.all([
    getEvidence({ status: "pending" }),
    getEvidence(),
  ]);
  const done = all.filter((e) => e.status !== "pending").slice(0, 30);
  return (
    <ReviewsClient
      waiting={[...waiting].reverse()}
      done={done}
      me={member.personSlug}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0010_skill_evidence.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
