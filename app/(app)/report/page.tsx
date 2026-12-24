import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { getReports } from "@/lib/reports";
import { ReportClient } from "./report-client";

export const metadata: Metadata = { title: "แจ้งปัญหา" };

// แจ้งปัญหาที่เจอในเว็บ หรือเสนอสิ่งที่อยากให้เว็บทำ เข้าจากปุ่มรายการบนแถบบน (หน้าย่อยของฟีเจอร์ของเว็บ)
// ?from=/ทาง เติมช่อง "หน้าที่เจอ" ให้ ใช้กับลิงก์จากหน้าแจ้งข้อผิดพลาด
export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const [member, { items, error }, sp] = await Promise.all([
    getMember(),
    getReports(),
    searchParams,
  ]);
  const from = typeof sp.from === "string" && /^\/[^\s]{0,199}$/.test(sp.from) ? sp.from : "";
  return (
    <ReportClient
      items={items}
      meId={member?.personId ?? null}
      committee={isCommittee(member)}
      from={from}
      dbError={
        error
          ? notReady("0030_reports.sql", isCommittee(member))
          : undefined
      }
    />
  );
}
