// ค่าเชื่อมต่อ Supabase จาก .env.local (ในเครื่อง) หรือ Environment Variables (Vercel)
// key นี้เป็นแบบ publishable เปิดเผยได้ สิทธิ์ถูกคุมด้วยกฎของตาราง (RLS) ห้ามใช้ secret key ในโค้ดฝั่งเว็บ
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase รุ่นใหม่เรียกว่า publishable key รุ่นเก่าเรียก anon key ใช้ได้ทั้งสองชื่อ
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

// ข้ามการล็อกอินตอนพัฒนาในเครื่อง ตั้ง HWLAB_SKIP_AUTH=1 ใน .env.local ไม่มีผลบนเว็บจริง
export const skipAuth =
  process.env.NODE_ENV !== "production" && process.env.HWLAB_SKIP_AUTH === "1";

export const MEMBER_EMAIL_DOMAIN = "@kmitl.ac.th";

// บัญชีที่เข้าสู่ระบบได้แม้ไม่ใช่ @kmitl.ac.th (ยังต้องมีแถวในตาราง members เหมือนทุกคน)
// บัญชีกลางของแล็บ เพิ่มใน 0031_lab_account.sql พร้อมยกเว้นใน constraint ของ members ต้องแก้สองที่ให้ตรงกัน
// ไม่ใช้กับอีเวนต์ที่รับเฉพาะนักศึกษา KMITL
export const EXTRA_MEMBER_EMAILS: readonly string[] = ["hardwarelab.ce.kmitl@gmail.com"];

export const isMemberEmail = (email: string) =>
  email.endsWith(MEMBER_EMAIL_DOMAIN) || EXTRA_MEMBER_EMAILS.includes(email);
