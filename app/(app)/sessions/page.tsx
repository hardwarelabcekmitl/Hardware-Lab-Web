import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog-server";
import { getMember, isCommittee } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { gapRows } from "@/lib/derive";
import { getRoster } from "@/lib/roster";
import { getSessions } from "@/lib/sessions";
import { SessionsClient } from "./sessions-client";

export const metadata: Metadata = { title: "รอบสอน" };

// รอบสอน: รุ่นพี่เปิดรอบสอนลงมือทำ น้องลงชื่อ หลังรอบคนสอนเช็กชื่อ
export default async function SessionsPage() {
  const [{ members }, member, { items, now, error }] = await Promise.all([
    getRoster(),
    getMember(),
    getSessions(),
  ]);
  // เรื่องที่ควรเปิดรอบ = มีคนอยากเรียน และมีคนในแล็บสอนได้อย่างน้อยหนึ่งคน
  const ready = gapRows((await getCatalog()).skills, members)
    .filter((r) => r.teach > 0)
    .slice(0, 6);
  return (
    <SessionsClient
      items={items}
      now={now}
      ready={ready}
      committee={isCommittee(member)}
      canOpen={Boolean(member?.personId) || isCommittee(member)}
      dbError={
        error
          ? notReady("0009_profiles_sessions.sql", isCommittee(member))
          : undefined
      }
    />
  );
}
