// ค่าที่ app/auth/google (เริ่ม) กับ app/auth/google/callback (รับผล) ใช้ร่วมกัน ฝั่งเซิร์ฟเวอร์เท่านั้น
// เว็บคุยกับ Google เอง แล้วส่ง ID token ให้ Supabase หน้าเลือกบัญชีของ Google จึงแสดงโดเมนของแล็บ ไม่ใช่ supabase.co
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
// เก็บ state, nonce และ PKCE verifier ระหว่างไป Google คั่นด้วยจุด
export const GOOGLE_COOKIE = "hwlab-google";
export const GOOGLE_COOKIE_PATH = "/auth/google";
export const googleRedirectUri = (origin: string) =>
  `${origin}/auth/google/callback`;
