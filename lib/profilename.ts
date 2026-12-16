// ชื่อโปรไฟล์ (people.profilename) ใช้ในลิงก์หน้าสาธารณะ /profile/<ชื่อ> ใช้ได้ทั้งสองฝั่ง
// กฎเดียวกับ set_profilename ใน supabase/migrations/0015_person_ids.sql
export const PROFILENAME_RE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
export const PROFILENAME_MAX = 30;
export const PROFILENAME_RULE =
  "ใช้ได้เฉพาะ a ถึง z ตัวเลข และ - ยาว 3 ถึง 30 ตัว ขึ้นต้นและลงท้ายด้วยตัวอักษรหรือตัวเลข";

// ระหว่างพิมพ์: ตัวพิมพ์เล็ก ตัดอักษรที่ใช้ไม่ได้ ไม่ให้มี - ติดกัน
export const typingProfilename = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, PROFILENAME_MAX);
