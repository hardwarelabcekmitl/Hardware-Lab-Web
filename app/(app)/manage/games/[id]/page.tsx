import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NeedPerm } from "@/components/committee-only";
import { GameForm } from "@/components/game-form";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { allTags } from "@/lib/game-format";
import { getAdminGames } from "@/lib/games";
import { can, PERMS } from "@/lib/permissions";

export const metadata: Metadata = { title: "แก้บอร์ดเกม" };

export default async function EditGamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "games.manage"))
    return <NeedPerm label={PERMS["games.manage"]} />;
  const [{ id }, { items }] = await Promise.all([params, getAdminGames()]);
  const game = /^\d{1,9}$/.test(id)
    ? items.find((g) => g.id === Number(id))
    : undefined;
  if (!game) notFound();
  return (
    <section className="card stack--full">
      <CardHead page title={`แก้ ${game.name}`} />
      <GameForm key={game.id} game={game} knownTags={allTags(items)} />
    </section>
  );
}
