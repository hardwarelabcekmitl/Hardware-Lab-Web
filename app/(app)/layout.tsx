import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { RosterProvider } from "@/components/roster";
import { getMember } from "@/lib/auth";
import { getRoster } from "@/lib/roster";

// ทุกหน้าในโฟลเดอร์ (app) ใช้โครงเดียวกัน: แถบบน แถบไอคอน และพื้นที่การ์ด
// เข้าได้เฉพาะสมาชิกที่ล็อกอินแล้ว (ดู lib/auth.ts) คนอื่นถูกส่งไป /login
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getMember();
  if (!member) redirect("/login");
  const { members, meId, me } = await getRoster();
  return (
    <RosterProvider members={members} meId={meId}>
      <Shell
        user={{
          nick: member.nickname,
          profileHref: meId ? `/members/${meId}` : null,
          image: me.image,
        }}
      >
        {children}
      </Shell>
    </RosterProvider>
  );
}
