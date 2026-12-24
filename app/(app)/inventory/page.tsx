import type { Metadata } from "next";
import { getMember } from "@/lib/auth";
import { notReady } from "@/lib/db-error";
import { can } from "@/lib/permissions";
import { getInventory, getLoans } from "@/lib/inventory";
import { getProjects } from "@/lib/projects";
import { dateParts } from "@/lib/thai-date";
import { InventoryClient } from "./inventory-client";

export const metadata: Metadata = { title: "อุปกรณ์ห้อง 503" };

// รายการอุปกรณ์ของห้อง 503: ค้นหาของ ดูว่าอยู่ตำแหน่งไหน เหลือเท่าไร ใครถืออยู่ และขอยืมหรือขอเบิก
export default async function InventoryPage() {
  const [inv, loans, member, projects] = await Promise.all([
    getInventory(),
    getLoans(),
    getMember(),
    getProjects(),
  ]);
  const me = member?.personId ?? null;
  const mine = loans.filter(
    (l) =>
      l.borrower === me && (l.status === "requested" || l.status === "out"),
  );
  const waiting = loans.filter(
    (l) => l.status === "requested" && l.borrower !== me,
  ).length;
  // วันที่จัดรูปที่เซิร์ฟเวอร์ ให้ตรงกับเบราว์เซอร์
  const due: Record<string, string> = {};
  for (const h of inv.holders)
    if (h.dueAt) due[h.dueAt] = dateParts(h.dueAt).short;
  for (const l of mine) if (l.dueAt) due[l.dueAt] = dateParts(l.dueAt).short;
  return (
    <InventoryClient
      inv={inv}
      mine={mine}
      due={due}
      canDesk={Boolean(member?.roomAccess)}
      committee={can(member?.perms, "inventory.manage")}
      blocked={Boolean(member?.loanBlocked)}
      waiting={member?.roomAccess ? waiting : 0}
      projects={projects.items
        .filter((p) => p.status === "idea" || p.status === "doing")
        .map((p) => ({ id: p.id, title: p.title }))}
      dbError={
        inv.error
          ? notReady("0027_inventory_loans.sql", can(member?.perms, "inventory.manage"))
          : undefined
      }
    />
  );
}
