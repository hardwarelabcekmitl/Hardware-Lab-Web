import { GAME_COLUMNS, toGame, type Game } from "@/lib/game-format";
import { isAllowedImage } from "@/lib/media";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// บอร์ดเกมทั้งหมดรวมที่ซ่อนอยู่ สำหรับหน้าจัดการ (/manage/games) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// อ่านด้วย session ของคนที่เข้าสู่ระบบ กฎของตาราง (0025) ให้เห็นเกมที่ซ่อนเฉพาะคนที่มีสิทธิ์ games.manage
// Mockup และโหมดตัวอย่างคืนข้อมูลสมมติจาก lib/dev-sample.ts
export async function getAdminGames(): Promise<{
  items: Game[];
  error?: string;
}> {
  if (await sampleOn()) {
    const { sampleGames } = await import("@/lib/dev-sample");
    return { items: sampleGames() };
  }
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("board_games")
    .select(GAME_COLUMNS)
    .order("name");
  if (error) return { items: [], error: error.message };
  return { items: (data ?? []).map((r) => toGame(r, isAllowedImage)) };
}
