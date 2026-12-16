import type { Metadata } from "next";
import { CommitteeOnly } from "@/components/committee-only";
import { getMember, isCommittee } from "@/lib/auth";
import { getRoles } from "@/lib/roles";
import { RolesClient } from "./roles-client";

export const metadata: Metadata = { title: "Role และสิทธิ์" };

// กรรมการสร้าง role เลือกสิทธิ์ และเพิ่มสมาชิกเข้า role (0020_roles.sql)
// กรรมการคือ role พื้นฐาน committee (0023) ตั้งและถอดกรรมการที่หน้านี้ที่เดียว
export default async function RolesPage() {
  const member = await getMember();
  if (!isCommittee(member)) return <CommitteeOnly />;
  const { roles, error } = await getRoles();
  return (
    <RolesClient
      roles={roles}
      dbError={
        error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0020_roles.sql และ 0021_roles_grants.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
