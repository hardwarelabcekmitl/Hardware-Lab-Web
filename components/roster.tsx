"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Member } from "@/lib/data";

// รายชื่อสมาชิกจริงสำหรับ client component ของหน้าหลังล็อกอิน
// app/(app)/layout.tsx อ่านจากฐานข้อมูล (lib/roster.ts) แล้วส่งลงมาที่นี่
type Value = { members: Member[]; meId: string | null };
const RosterContext = createContext<Value>({ members: [], meId: null });

export function RosterProvider({
  members,
  meId,
  children,
}: Value & { children: ReactNode }) {
  return (
    <RosterContext.Provider value={{ members, meId }}>
      {children}
    </RosterContext.Provider>
  );
}
export const useRoster = () => useContext(RosterContext);
