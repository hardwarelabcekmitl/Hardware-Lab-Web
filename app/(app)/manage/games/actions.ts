"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getMember } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { gameRow, type GameInput } from "@/lib/game-format";
import { isAllowedImage } from "@/lib/media";
import { can } from "@/lib/permissions";
import { PUBLIC_GAMES_TAG } from "@/lib/public-games";
import { mockupBlock } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";

// เพิ่ม แก้ และลบบอร์ดเกมจากฟอร์ม (components/game-form.tsx)
// ตรวจสิทธิ์สองชั้น: ที่นี่ และกฎของตาราง board_games (0025_board_games.sql)
const MIGRATION = "0025_board_games.sql";
type Result = { error?: string; id?: number };
const DENIED = { error: "ทำได้เฉพาะกรรมการ และสมาชิกที่มีสิทธิ์จัดการคลังบอร์ดเกม" };

const done = () => {
  // หน้าสาธารณะอ่านผ่าน cache ที่ติดป้ายนี้ ล้างแล้วรายการใหม่ขึ้นทันที
  updateTag(PUBLIC_GAMES_TAG);
  revalidatePath("/games", "layout");
  revalidatePath("/manage/games", "layout");
};

export async function saveGame(
  id: number | null,
  input: GameInput,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "games.manage")) return DENIED;
  const parsed = gameRow(input, isAllowedImage);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createSupabaseServer();
  const row = { ...parsed.row, updated_at: new Date().toISOString() };
  const { data, error } =
    id === null
      ? await supabase.from("board_games").insert(row).select("id").single()
      : await supabase
          .from("board_games")
          .update(row)
          .eq("id", id)
          .select("id")
          .single();
  if (error) return { error: dbMessage("บันทึกไม่สำเร็จ", error, MIGRATION, true) };
  done();
  return { id: Number(data.id) };
}

export async function deleteGame(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member || !can(member.perms, "games.manage")) return DENIED;
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("board_games").delete().eq("id", id);
  if (error) return { error: dbMessage("ลบไม่สำเร็จ", error, MIGRATION, true) };
  done();
  return {};
}
