import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { GAME_COLUMNS, toGame, type Game } from "@/lib/game-format";
import { isAllowedImage } from "@/lib/media";
import {
  SUPABASE_KEY as key,
  SUPABASE_URL as url,
  skipAuth,
} from "@/lib/supabase/env";

// บอร์ดเกมของแล็บ สำหรับหน้าสาธารณะ /games ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// อ่านด้วยสิทธิ์คนนอก (เห็นเฉพาะ is_public) ติดป้าย cache PUBLIC_GAMES_TAG หน้าจัดการบอร์ดเกมล้างป้ายนี้หลังบันทึก
// บนเว็บจริงหน้าสาธารณะไม่ใช้ข้อมูลสมมติ เพราะ cache ใช้ร่วมกันทุกคน ถ้ายังไม่ได้รัน 0025 หรือเรียกไม่สำเร็จ จะได้รายการว่าง
export const PUBLIC_GAMES_TAG = "public-games";

export const getPublicGames = cache(async (): Promise<Game[]> => {
  // โหมดตัวอย่างในเครื่อง (HWLAB_SKIP_AUTH=1 ไม่มีผลบนเว็บจริง): ใช้เกมสมมติ ไว้ตรวจหน้าจอก่อนมีข้อมูลจริง
  if (skipAuth) {
    const { sampleGames } = await import("@/lib/dev-sample");
    return sampleGames().filter((g) => g.isPublic);
  }
  if (!url || !key) return [];
  const db = createClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          next: { revalidate: 300, tags: [PUBLIC_GAMES_TAG] },
        }),
    },
  });
  const { data, error } = await db
    .from("board_games")
    .select(GAME_COLUMNS)
    .eq("is_public", true)
    .order("name");
  if (error) {
    console.warn("[public-games]", error.message);
    return [];
  }
  return (data ?? []).map((r) => toGame(r, isAllowedImage));
});

export async function getPublicGame(id: string): Promise<Game | null> {
  if (!/^\d{1,9}$/.test(id)) return null;
  return (await getPublicGames()).find((g) => g.id === Number(id)) ?? null;
}
