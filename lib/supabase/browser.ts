import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

// ตัวเชื่อม Supabase ฝั่งเบราว์เซอร์ ใช้เริ่มการล็อกอินด้วย Google
export function createSupabaseBrowser() {
  return createBrowserClient(SUPABASE_URL!, SUPABASE_KEY!);
}
