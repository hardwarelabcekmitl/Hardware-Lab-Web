import type { Metadata } from "next";
import { MembersClient } from "./members-client";

export const metadata: Metadata = { title: "สมาชิก" };

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";

// ลิงก์ตรงเข้าหน้านี้พร้อมตัวกรองได้: /members?q=…&track=…&skill=…&rel=teach|can|want
export default async function MembersPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const sp = await searchParams;
  const rel = one(sp.rel);
  return (
    <MembersClient
      initial={{
        q: one(sp.q),
        year: one(sp.year),
        track: one(sp.track),
        skill: one(sp.skill),
        rel: rel === "can" || rel === "want" ? rel : "teach",
      }}
    />
  );
}
