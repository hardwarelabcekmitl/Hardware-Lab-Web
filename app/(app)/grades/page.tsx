import type { Metadata } from "next";
import { getMyGradeList } from "@/lib/grades";
import { GradesClient } from "./grades-client";

export const metadata: Metadata = { title: "เกรดของฉัน" };

// นำเข้าเกรดจาก transcript และดูเกรดของตัวเอง
export default async function GradesPage() {
  return <GradesClient saved={await getMyGradeList()} />;
}
