import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import { NeedPerm } from "@/components/committee-only";
import { getMember, isCommittee } from "@/lib/auth";
import { getInventory } from "@/lib/inventory";
import { getAdminMembers } from "@/lib/members-admin";
import { MEMBER_EMAIL_DOMAIN } from "@/lib/supabase/env";
import { MembersAdminClient } from "./members-admin-client";

export const metadata: Metadata = { title: "สมาชิกและสิทธิ์" };

// กรรมการรับสมาชิกใหม่ ตั้งกรรมการ แก้ชั้นปี ซ่อนการ์ด และนำสมาชิกออก
export default async function AdminMembersPage() {
  const member = await getMember();
  if (!member || !can(member.perms, "members.manage")) return <NeedPerm label={PERMS["members.manage"]} />;
  const [{ items, error }, inv] = await Promise.all([
    getAdminMembers(),
    getInventory(),
  ]);
  // จำนวนรายการที่สมาชิกแต่ละคนยืมอยู่ ใช้เตือนก่อนนำออกจากแล็บ (คีย์คือ people.id)
  const holding: Record<string, number> = {};
  for (const h of inv.holders)
    if (h.borrower) holding[h.borrower] = (holding[h.borrower] ?? 0) + 1;
  return (
    <MembersAdminClient
      items={items}
      holding={holding}
      myStudentId={member.studentId}
      emailDomain={MEMBER_EMAIL_DOMAIN}
      iAmCommittee={isCommittee(member)}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0011_member_admin.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
