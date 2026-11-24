import type { Metadata } from "next";
import { CommitteeOnly } from "@/components/committee-only";
import { getMember } from "@/lib/auth";
import { getAdminMembers } from "@/lib/members-admin";
import { MEMBER_EMAIL_DOMAIN } from "@/lib/supabase/env";
import { MembersAdminClient } from "./members-admin-client";

export const metadata: Metadata = { title: "สมาชิกและสิทธิ์" };

// กรรมการรับสมาชิกใหม่ ตั้งกรรมการ แก้ชั้นปี ซ่อนการ์ด และนำสมาชิกออก
export default async function AdminMembersPage() {
  const member = await getMember();
  if (member?.role !== "committee") return <CommitteeOnly />;
  const { items, error } = await getAdminMembers();
  return (
    <MembersAdminClient
      items={items}
      myStudentId={member.studentId}
      emailDomain={MEMBER_EMAIL_DOMAIN}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0011_member_admin.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
