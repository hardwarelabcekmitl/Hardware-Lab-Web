// แปลงข้อผิดพลาดจาก Supabase เป็นข้อความที่คนอ่านแล้วรู้ว่าต้องทำอะไร
// ตารางยังไม่มี (PGRST205) = ยังไม่ได้รัน migration ไฟล์นั้น
export function dbMessage(
  prefix: string,
  error: { code?: string; message: string },
  migration?: string,
) {
  if (
    error.code === "PGRST205" ||
    /Could not find the table/i.test(error.message)
  ) {
    return `ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน ${migration ?? "migration ล่าสุด"} ใน Supabase ก่อน`;
  }
  return `${prefix}: ${error.message}`;
}
