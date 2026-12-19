import type { Metadata } from "next";
import { getMember } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getInventory } from "@/lib/inventory";
import { getRoom } from "@/lib/room";
import { sampleOn } from "@/lib/sample-mode";
import { RoomClient } from "./room-client";

export const metadata: Metadata = { title: "ผังห้อง 503" };

// ผังห้อง 503: ดูว่าตู้ ชั้น และโต๊ะอยู่ตรงไหน ของชิ้นไหนเก็บอยู่ในตำแหน่งใด และค้นหาอุปกรณ์แล้วชี้ไปที่ตู้นั้น
// ?loc=<รหัสตำแหน่ง> เปิดมาแล้วเลือกตู้ที่มีตำแหน่งนั้นให้ (ลิงก์จากหน้ารายการอุปกรณ์)
export default async function RoomPage({
  searchParams,
}: {
  searchParams: Promise<{ loc?: string }>;
}) {
  const [{ loc }, doc, inv, member, sample] = await Promise.all([
    searchParams,
    getRoom(),
    getInventory(),
    getMember(),
    sampleOn(),
  ]);
  const committee = can(member?.perms, "inventory.manage");
  return (
    <RoomClient
      doc={doc}
      inv={inv}
      committee={committee}
      // โหมดข้อมูลตัวอย่างแก้เล่นได้ แต่ไม่บันทึกและไม่เก็บสำรองในเบราว์เซอร์ กันผังสมมติหลุดไปทับผังจริง
      canSave={committee && !sample}
      initialLoc={typeof loc === "string" ? loc.slice(0, 24) : null}
    />
  );
}
