import { redirect } from "next/navigation";
import { sampleOn } from "@/lib/sample-mode";
import { getCatalog } from "@/lib/catalog-server";
import { Shell } from "@/components/shell";
import { CatalogProvider } from "@/components/catalog";
import { RosterProvider } from "@/components/roster";
import { getMember } from "@/lib/auth";
import { getRoster } from "@/lib/roster";
import { skipAuth } from "@/lib/supabase/env";

// ทุกหน้าในโฟลเดอร์ (app) ใช้โครงเดียวกัน: แถบบน แถบไอคอน และพื้นที่การ์ด
// เข้าได้เฉพาะสมาชิกที่ล็อกอินแล้ว (ดู lib/auth.ts) คนอื่นถูกส่งไป /login
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getMember();
  if (!member) redirect("/login");
  const [{ members, meId, me }, catalog] = await Promise.all([
    getRoster(),
    getCatalog(),
  ]);
  return (
    <CatalogProvider catalog={catalog}>
      <RosterProvider members={members} meId={meId}>
        <Shell
          user={{
            nick: member.nickname,
            profileHref: meId ? `/members/${meId}` : null,
            image: me.image,
            committee: member.role === "committee",
            sample: skipAuth
              ? "dev"
              : (await sampleOn())
                ? "mockup"
                : undefined,
          }}
        >
          {children}
        </Shell>
      </RosterProvider>
    </CatalogProvider>
  );
}
