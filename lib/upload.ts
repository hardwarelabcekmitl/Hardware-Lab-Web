"use client";

import { MEDIA_BUCKET } from "@/lib/media";
import { createSupabaseBrowser } from "@/lib/supabase/browser";

// ย่อรูปในเครื่องคนอัปโหลดก่อน แล้วส่งเข้า Supabase Storage ด้วยบัญชีที่ล็อกอินอยู่
// กฎของ storage ตัดสินว่าใครอัปโหลดลงโฟลเดอร์ไหนได้: posts/ เฉพาะกรรมการ, people/<slug>/ เฉพาะเจ้าของ (0005, 0009)

// ย่อให้ด้านยาวไม่เกิน maxSide ใช้ WebP ถ้าเบราว์เซอร์ทำได้ ไม่งั้นใช้ JPEG (Safari)
async function shrink(file: File, maxSide: number): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const encode = (type: string, q: number) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
  const webp = await encode("image/webp", 0.82);
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg", 0.85);
  if (!jpeg) throw new Error("แปลงรูปไม่สำเร็จ");
  return jpeg;
}

// 1920 px ยังคมบนจอคอมและมือถือ รูปละราว 200 ถึง 300 KB ทำให้ 1 GB ของแผนฟรีเก็บได้หลายพันรูป
export async function uploadImage(
  file: File,
  folder: string,
  maxSide = 1920,
): Promise<string> {
  // โหมด Mockup (lib/sample-mode.ts) บันทึกอะไรไม่ได้ จึงไม่อัปโหลดรูปขึ้นที่เก็บจริง
  if (document.cookie.includes("hwlab-mockup=1"))
    throw new Error("ตอนนี้เป็นโหมด Mockup อัปโหลดรูปไม่ได้");
  const blob = await shrink(file, maxSide);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const storage = createSupabaseBrowser().storage.from(MEDIA_BUCKET);
  const { error } = await storage.upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error)
    throw new Error(
      error.message.includes("row-level security")
        ? "บัญชีนี้ไม่มีสิทธิ์อัปโหลด"
        : "อัปโหลดไม่สำเร็จ",
    );
  return storage.getPublicUrl(path).data.publicUrl;
}
