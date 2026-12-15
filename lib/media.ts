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

// รูปการ์ดของสมาชิกในตาราง people เก็บได้สามแบบ: ไฟล์ในโค้ด (/landing/...), URL เต็ม, หรือ path ใน bucket ของแล็บ (เช่น cards/y4-iq.webp)
// แบบสุดท้ายต้องเติมที่อยู่ของ bucket ก่อนใช้ ไม่เช่นนั้น next/image จะ error และทั้งหน้าเปิดไม่ได้ ค่าที่รูปแบบแปลกถือว่าไม่มีรูป
export const mediaSrc = (src: string | null | undefined) => {
  if (!src) return undefined;
  if (src.startsWith("/") || /^https?:\/\//.test(src)) return src;
  return MEDIA_PUBLIC_PREFIX && /^[A-Za-z0-9][A-Za-z0-9/_.-]*$/.test(src)
    ? `${MEDIA_PUBLIC_PREFIX}${src}`
    : undefined;
};
