import { createClient } from "@supabase/supabase-js";
import { PEOPLE, WORKS, type Lab, type Person, type Work, type Year } from "@/lib/landing";

// ข้อมูลของหน้าสาธารณะ (กิจกรรมและสมาชิก) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// อ่านจาก Supabase เมื่อมีค่าใน .env และตารางมีข้อมูล (ตาราง: supabase/migrations/0001_public_pages.sql)
// ถ้ายังไม่ได้ตั้งค่า ตารางยังไม่ถูกสร้าง ตารางว่าง หรือเรียกไม่สำเร็จ จะใช้ข้อมูลใน lib/landing.ts แทน เว็บจึงไม่ล่ม
// ตรวจว่าหน้านั้นอ่านจากที่ไหนได้จาก data-source ("db" หรือ "file") บน <div class="pub">
//
// หน้าที่เรียกไฟล์นี้ตั้ง revalidate ไว้ แก้ข้อมูลใน Supabase แล้วเว็บจะตามภายในไม่กี่นาที ไม่ต้อง deploy ใหม่

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase รุ่นใหม่เรียก key ฝั่งเว็บว่า publishable key รุ่นเก่าเรียก anon key ใช้ได้ทั้งสองชื่อ
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type PublicData = { works: Work[]; people: Person[]; source: "db" | "file" };

const fromFile = (): PublicData => ({ works: WORKS, people: PEOPLE, source: "file" });

type ActivityRow = { slug: string; title: string; tag: string; client: string | null; date_text: string | null; detail: string | null; cover: string | null; gallery: string[] | null };
type PersonRow = { slug: string; nickname: string; year: string; photo: string | null; labs: string[] | null };

// "alumni" คือค่าเดิมก่อน migration 0002 เปลี่ยนเป็น "grad" โค้ดรับได้ทั้งสองแบบ เว็บจึงไม่พังไม่ว่าจะ deploy ก่อนหรือรัน SQL ก่อน
const fixSlug = (s: string) => s.replace(/^alumni-/, "grad-");
const fixPhoto = (s: string) => s.replace("/alumni-", "/grad-");
const toYear = (y: string): Year => (y === "grad" || y === "alumni" ? "grad" : (Number(y) as Year));

export async function getPublicData(): Promise<PublicData> {
  if (!url || !key) return fromFile();
  try {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const [activities, people] = await Promise.all([
      db.from("activities").select("slug, title, tag, client, date_text, detail, cover, gallery").eq("is_public", true).order("sort"),
      db.from("people").select("slug, nickname, year, photo, labs").eq("is_public", true),
    ]);
    if (activities.error || people.error) {
      console.warn("[public-data] อ่าน Supabase ไม่สำเร็จ ใช้ข้อมูลในไฟล์แทน:", activities.error?.message ?? people.error?.message);
      return fromFile();
    }
    const a = (activities.data ?? []) as ActivityRow[];
    const p = (people.data ?? []) as PersonRow[];
    if (a.length + p.length === 0) return fromFile();
    return {
      source: "db",
      works: a.map((r) => ({
        slug: r.slug,
        title: r.title,
        tag: r.tag,
        client: r.client ?? undefined,
        date: r.date_text ?? undefined,
        detail: r.detail ?? undefined,
        image: r.cover ?? undefined,
        gallery: r.gallery ?? undefined,
      })),
      people: p.map((r) => ({
        slug: fixSlug(r.slug),
        nick: r.nickname,
        year: toYear(r.year),
        labs: (r.labs ?? ["hardware"]).filter((l): l is Lab => l === "hardware" || l === "smc"),
        image: r.photo ? fixPhoto(r.photo) : undefined,
      })),
    };
  } catch (e) {
    console.warn("[public-data] เรียก Supabase ไม่ได้ ใช้ข้อมูลในไฟล์แทน:", e);
    return fromFile();
  }
}
