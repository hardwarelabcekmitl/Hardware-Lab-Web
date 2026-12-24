import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { getFeatures } from "@/lib/features";
import { FeaturesClient } from "./features-client";

export const metadata: Metadata = { title: "ฟีเจอร์ของเว็บ" };

// รายการว่าเว็บแล็บทำอะไรได้แล้ว กำลังทำอะไร และวางแผนอะไรไว้ เข้าจากปุ่มบนแถบบน
// มีไว้ให้สมาชิก (เช่น กลุ่ม HW TNT) เห็นก่อนเริ่มโปรเจกต์ ว่าเรื่องไหนเว็บทำอยู่แล้วหรือกำลังจะทำ
export default async function FeaturesPage() {
  const [member, { items, error }] = await Promise.all([
    getMember(),
    getFeatures(),
  ]);
  return (
    <FeaturesClient
      items={items}
      committee={isCommittee(member)}
      dbError={
        error
          ? notReady("0026_web_features.sql", isCommittee(member))
          : undefined
      }
    />
  );
}
