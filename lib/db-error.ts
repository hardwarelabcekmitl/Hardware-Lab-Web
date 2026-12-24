// ยังไม่ได้รัน migration: ผู้ดูแลเห็นชื่อไฟล์ สมาชิกเห็นแค่ว่าต้องแจ้งใคร ชื่อไฟล์อยู่ใน log
export function notReady(migration: string, admin: boolean) {
  if (admin)
    return `ฐานข้อมูลยังไม่พร้อม กรรมการต้องรัน ${migration} ใน Supabase ก่อน`;
  console.warn("[db] ยังไม่ได้รัน", migration);
  return "ส่วนนี้ยังใช้ไม่ได้ แจ้งกรรมการแล็บ";
}

// แปลงข้อผิดพลาดจาก Supabase เป็นข้อความที่คนอ่านแล้วรู้ว่าต้องทำอะไร
// ตารางยังไม่มี (PGRST205) = ยังไม่ได้รัน migration ไฟล์นั้น
export function dbMessage(
  prefix: string,
  error: { code?: string; message: string },
  migration?: string,
  admin = false,
) {
  if (
    error.code === "PGRST205" ||
    /Could not find the table/i.test(error.message)
  ) {
    return notReady(migration ?? "migration ล่าสุด", admin);
  }
  return `${prefix}: ${error.message}`;
}
