import { SUPABASE_URL } from "@/lib/supabase/env";

// ที่เก็บรูปของโพสต์: Supabase Storage bucket "media" (สร้างใน supabase/migrations/0005_media_storage.sql)
// เปิดให้ทุกคนดูรูปได้ แต่อัปโหลดได้เฉพาะกรรมการ (กฎใน storage.objects)
// แผนฟรีเก็บได้ 1 GB และส่งข้อมูลออก 5 GB ต่อเดือน รูปจึงถูกย่อในเครื่องคนอัปโหลดก่อนส่ง (components/post-form.tsx)
export const MEDIA_BUCKET = "media";
export const MEDIA_PUBLIC_PREFIX = SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${MEDIA_BUCKET}/`
  : null;

// รูปที่ยอมรับในโพสต์: อยู่ใน bucket ของแล็บ หรือรูปเดิมในโค้ด (/landing/...)
export const isAllowedImage = (src: string) =>
  src.startsWith("/landing/") ||
  (MEDIA_PUBLIC_PREFIX ? src.startsWith(MEDIA_PUBLIC_PREFIX) : false);

// รูปการ์ดของสมาชิกในตาราง people เก็บเป็นทางใน bucket เช่น "cards/y3-pentor.webp" (supabase/migrations/0014_card_photos.sql)
// ไม่เก็บที่อยู่เต็ม เพื่อไม่ให้ที่อยู่ของโปรเจกต์ Supabase อยู่ใน SQL ส่วนค่าเก่าที่ขึ้นต้นด้วย / หรือ http ใช้ตามเดิม
export const cardPhotoUrl = (s: string | null | undefined) => {
  if (!s) return undefined;
  if (s.startsWith("/") || s.startsWith("http")) return s;
  return MEDIA_PUBLIC_PREFIX ? MEDIA_PUBLIC_PREFIX + s : undefined;
};
