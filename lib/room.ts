import { sampleRoom } from "@/lib/dev-sample";
import { EMPTY_ROOM, cleanRoom, type RoomDoc } from "@/lib/room-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// ผังห้อง 503 จากตาราง lab_settings ที่ key 'room503' (0027) สมาชิกทุกคนอ่านได้ ผู้ที่มีสิทธิ์ inventory.manage แก้ได้
// ยังไม่มีแถวนี้ = ยังไม่มีผัง ค่าที่อ่านได้ผ่าน cleanRoom ก่อนใช้ทุกครั้ง
export async function getRoom(): Promise<RoomDoc> {
  if (await sampleOn()) return sampleRoom();
  if (!hasSupabase) return EMPTY_ROOM;
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("lab_settings")
    .select("value")
    .eq("key", "room503");
  if (error) return EMPTY_ROOM;
  return cleanRoom(data?.[0]?.value);
}
