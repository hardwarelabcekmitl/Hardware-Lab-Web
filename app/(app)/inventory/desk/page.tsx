import type { Metadata } from "next";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { getInventory, getLoans } from "@/lib/inventory";
import { getProjects } from "@/lib/projects";
import { dateParts } from "@/lib/thai-date";
import { DeskClient } from "./desk-client";

export const metadata: Metadata = { title: "รายการยืมคืน" };

// รายการยืมคืนของห้อง 503: อนุมัติคำขอและส่งมอบ รับคืน และบันทึกการยืมของผู้ที่ไม่ใช่สมาชิก
// ใช้ได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503 (ฐานข้อมูลตรวจซ้ำอีกชั้น)
export default async function DeskPage() {
  const member = await getMember();
  if (!member?.roomAccess) {
    return (
      <section className="card stack--full">
        <CardHead title="เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503" />
        <p className="lede">
          หน้านี้ใช้อนุมัติการยืมและรับคืนอุปกรณ์ ถ้าต้องใช้ ติดต่อกรรมการแล็บให้เพิ่มสิทธิ์
        </p>
      </section>
    );
  }
  const [inv, loans, projects] = await Promise.all([
    getInventory(),
    getLoans(),
    getProjects(),
  ]);
  const when: Record<string, string> = {};
  for (const l of loans)
    for (const t of [l.requestedAt, l.dueAt, l.returnedAt])
      if (t) when[t] = dateParts(t).short;
  return (
    <DeskClient
      inv={inv}
      loans={loans}
      when={when}
      me={member.personId}
      projects={projects.items.map((p) => ({ id: p.id, title: p.title }))}
    />
  );
}
