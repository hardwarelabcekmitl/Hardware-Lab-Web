import { MEDIA_PUBLIC_PREFIX } from "@/lib/media";
import type { createSupabaseServer } from "@/lib/supabase/server";

// โฟลเดอร์รูปของสมาชิกใน bucket media ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// รูปใหม่อัปโหลดที่ people/<id>/ รูปที่อัปโหลดก่อน 0015 อยู่ที่ people/<slug เดิม>/ ไม่ได้ย้าย
// ทั้งสองโฟลเดอร์นับเป็นของสมาชิกคนนั้น (กฎใน storage ของ 0015 ก็ให้ลบได้ทั้งสองที่)
type Db = Awaited<ReturnType<typeof createSupabaseServer>>;

export async function ownPhotoPrefixes(
  supabase: Db,
  personId: string,
): Promise<string[]> {
  if (!MEDIA_PUBLIC_PREFIX) return [];
  const { data } = await supabase
    .from("people")
    .select("legacy_slug")
    .eq("id", personId)
    .maybeSingle();
  const folders = [personId, data?.legacy_slug].filter(
    (f): f is string => typeof f === "string" && f !== "",
  );
  return folders.map((f) => `${MEDIA_PUBLIC_PREFIX}people/${f}/`);
}

export const inOwnFolder = (url: string, prefixes: string[]) =>
  prefixes.some((p) => url.startsWith(p));
