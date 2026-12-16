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

// ไฟล์ที่ผู้สมัครแนบในฟอร์มของอีเวนต์ (bucket applications ไม่เปิดสาธารณะ 0016) ผู้สมัครไม่ต้องเข้าสู่ระบบ
// รูปย่อให้ด้านยาวไม่เกิน 1600 px ก่อนส่ง ไฟล์อื่นส่งตามเดิม ชื่อไฟล์ใน bucket เป็น uuid ส่วนชื่อเดิมเก็บไว้ในคำตอบ
export async function uploadApplicationFile(
  file: File,
  eventId: string,
  asImage: boolean,
): Promise<{ path: string; name: string }> {
  const { FILE_EXT, LIMIT } = await import("@/lib/open-event-format");
  let blob: Blob = file;
  if (asImage) {
    if (!file.type.startsWith("image/")) throw new Error("เลือกไฟล์รูป");
    blob = await shrink(file, 1600);
  }
  // บางเครื่องไม่บอกชนิดของไฟล์ Office ใช้นามสกุลแทน
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type =
    blob.type ||
    Object.entries(FILE_EXT).find(([, e]) => e === fromName || (fromName === "jpeg" && e === "jpg"))?.[0] ||
    "";
  const ext = FILE_EXT[type];
  if (!ext) throw new Error("ไฟล์ชนิดนี้แนบไม่ได้ ใช้ PDF รูป หรือเอกสาร Office");
  if (blob.size > LIMIT.fileMb * 1024 * 1024)
    throw new Error(`ไฟล์ใหญ่เกิน ${LIMIT.fileMb} MB`);
  const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createSupabaseBrowser()
    .storage.from("applications")
    .upload(path, blob, { contentType: type, upsert: false });
  if (error)
    throw new Error(
      error.message.includes("row-level security")
        ? "อีเวนต์นี้ปิดรับสมัครแล้ว"
        : "อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง",
    );
  return { path, name: file.name.slice(0, 200) };
}
