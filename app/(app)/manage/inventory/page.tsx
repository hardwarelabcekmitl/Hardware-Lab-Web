import type { Metadata } from "next";
import { NeedPerm } from "@/components/committee-only";
import { getMember } from "@/lib/auth";
import { can, PERMS } from "@/lib/permissions";
import { getInventory } from "@/lib/inventory";
import { InventoryAdminClient } from "./inventory-admin-client";

export const metadata: Metadata = { title: "ทะเบียนอุปกรณ์" };

// กรรมการจัดการทะเบียนอุปกรณ์ห้อง 503: เพิ่ม แก้ นำเข้าจากไฟล์ ตั้งตำแหน่งจัดเก็บ และตั้งจำนวนวันที่ยืมได้
export default async function AdminInventoryPage() {
  const member = await getMember();
  if (!member || !can(member.perms, "inventory.manage"))
    return <NeedPerm label={PERMS["inventory.manage"]} />;
  const inv = await getInventory();
  return (
    <InventoryAdminClient
      inv={inv}
      dbError={
        inv.error
          ? "ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน 0027_inventory_loans.sql ใน Supabase ก่อน"
          : undefined
      }
    />
  );
}
