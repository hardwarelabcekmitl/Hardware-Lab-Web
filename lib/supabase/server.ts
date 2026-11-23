import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

// ตัวเชื่อม Supabase ฝั่งเซิร์ฟเวอร์ที่รู้ว่าใครล็อกอินอยู่ (อ่านจากคุกกี้ของคำขอ)
// ใช้ใน server component, route handler และ server action เรียกเมื่อ hasSupabase เป็น true เท่านั้น
export async function createSupabaseServer() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL!, SUPABASE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) =>
            store.set(name, value, options),
          );
        } catch {
          // server component ตั้งคุกกี้ไม่ได้ ไม่เป็นไร proxy.ts ต่ออายุคุกกี้ให้ทุกคำขออยู่แล้ว
        }
      },
    },
  });
}
