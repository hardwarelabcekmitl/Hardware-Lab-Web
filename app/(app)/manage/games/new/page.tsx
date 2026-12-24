import type { Metadata } from "next";
import { NeedPerm } from "@/components/committee-only";
import { GameForm } from "@/components/game-form";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { allTags } from "@/lib/game-format";
import { getAdminGames } from "@/lib/games";
import { can, PERMS } from "@/lib/permissions";

export const metadata: Metadata = { title: "เพิ่มบอร์ดเกม" };

export default async function NewGamePage() {
  const member = await getMember();
  if (!member || !can(member.perms, "games.manage"))
    return <NeedPerm label={PERMS["games.manage"]} />;
  const { items } = await getAdminGames();
  return (
    <section className="card stack--full">
      <CardHead page title="เพิ่มบอร์ดเกม" />
      <GameForm game={null} knownTags={allTags(items)} />
    </section>
  );
}
