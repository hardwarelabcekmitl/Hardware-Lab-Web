import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import {
  AWARDS,
  PEOPLE,
  WORKS,
  type Award,
  type Lab,
  type Person,
  type PostKind,
  type Work,
  type Year,
} from "@/lib/landing";
import { toProfile } from "@/lib/profiles";
import { SUPABASE_KEY as key, SUPABASE_URL as url } from "@/lib/supabase/env";
import { mediaSrc } from "@/lib/media";
import { fullNameOf, type NameRow } from "@/lib/person-name";

// ข้อมูลของหน้าสาธารณะ (โพสต์และสมาชิก) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
//
// อ่านจาก Supabase เมื่อมีค่าใน .env และตารางมีข้อมูล (ตาราง: supabase/migrations/)
// ถ้ายังไม่ได้ตั้งค่า ตารางยังไม่ถูกสร้าง ตารางว่าง หรือเรียกไม่สำเร็จ จะใช้ข้อมูลใน lib/landing.ts แทน เว็บจึงไม่ล่ม
// ตรวจว่าหน้านั้นอ่านจากที่ไหนได้จาก data-source ("db" หรือ "file") บน <div class="pub">
//
// โพสต์ทุกชนิดอยู่ในตาราง activities แยกด้วยช่อง kind: activity (กิจกรรม), work (ผลงาน), award (รางวัล ขึ้น Hall of Fame)
// หน้าที่เรียกไฟล์นี้ตั้ง revalidate ไว้ และหน้าโพสต์ของกรรมการสั่งสร้างหน้าใหม่ทันทีหลังบันทึก

// ป้ายของข้อมูลหน้าสาธารณะใน cache ของ Next.js
export const PUBLIC_DATA_TAG = "public-data";

export type PublicData = {
  posts: Work[]; // ทุกชนิด ใช้หาหน้ารายละเอียด
  works: Work[]; // กิจกรรมและผลงาน
  awards: Award[]; // รางวัล
  people: Person[];
  source: "db" | "file";
};

const toAward = (w: Work): Award => ({
  slug: w.slug,
  title: w.title,
  event: w.event ?? w.tag,
  detail: w.client ?? "",
  image: w.image,
});

const fromFile = (): PublicData => ({
  posts: WORKS,
  works: WORKS,
  awards: AWARDS,
  people: PEOPLE,
  source: "file",
});

type PostRow = {
  slug: string;
  title: string;
  tag: string;
  client: string | null;
  date_text: string | null;
  detail: string | null;
  cover: string | null;
  gallery: string[] | null;
  kind?: string | null; // ไม่มีช่องนี้ก่อนรัน 0004
  event?: string | null;
};
type PersonRow = {
  id: number;
  profilename: string;
  legacy_slug: string;
  nickname: string;
  year: string;
  photo: string | null;
  labs: string[] | null;
};

// "alumni" คือค่าเดิมก่อน migration 0002 เปลี่ยนเป็น "grad" โค้ดรับได้ทั้งสองแบบ เว็บจึงไม่พังไม่ว่าจะ deploy ก่อนหรือรัน SQL ก่อน
const fixPhoto = (s: string) => s.replace("/alumni-", "/grad-");
const toYear = (y: string): Year =>
  y === "grad" || y === "alumni" ? "grad" : (Number(y) as Year);
const toKind = (k?: string | null): PostKind =>
  k === "work" || k === "award" ? k : "activity";

// cache: หลายชิ้นในหน้าเดียวกัน (แถบบน เนื้อหา) เรียกซ้ำได้โดยถามฐานข้อมูลครั้งเดียว
export const getPublicData = cache(async (): Promise<PublicData> => {
  if (!url || !key) return fromFile();
  try {
    // ทุกการเรียกฐานข้อมูลติดป้าย PUBLIC_DATA_TAG ไว้ หน้าโพสต์ของกรรมการล้างป้ายนี้หลังบันทึกหรือลบ เว็บจึงเปลี่ยนทันที
    // ถ้าไม่ติดป้าย Vercel จะเก็บคำตอบเดิมไว้ได้นานถึง 5 นาทีแม้สร้างหน้าใหม่แล้ว
    const db = createClient(url, key, {
      auth: { persistSession: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            next: { revalidate: 300, tags: [PUBLIC_DATA_TAG] },
          }),
      },
    });
    const [posts, people, profiles, certified, names] = await Promise.all([
      // select("*") เพื่อให้ใช้ได้ทั้งก่อนและหลังเพิ่มช่อง kind
      db
        .from("activities")
        .select("*")
        .eq("is_public", true)
        .order("sort")
        .order("created_at", { ascending: false }),
      db
        .from("people")
        .select("id, profilename, legacy_slug, nickname, year, photo, labs")
        .eq("is_public", true),
      // ตาราง profiles มาใน 0009 ถ้ายังไม่ได้รัน จะได้ error แล้วข้ามไป หน้ายังใช้ได้ตามเดิม
      db.from("profiles").select("*"),
      // ฟังก์ชันนี้มาใน 0012 คืนเฉพาะชื่อเรื่องกับระดับของคนที่การ์ดเป็นสาธารณะและไม่ได้ปิดการแสดง
      // get: true = เรียกแบบ GET เพื่อให้ Next.js เก็บคำตอบใน cache ได้เหมือนคำถามอื่นในหน้านี้
      db.rpc("certified_skills", {}, { get: true }),
      // ชื่อและนามสกุล (0028) กฎของตารางคืนเฉพาะคนที่เปิดแสดงสาธารณะ ถ้ายังไม่ได้รัน จะได้ error แล้วข้ามไป
      db.from("person_names").select("person_id, first_name, last_name"),
    ]);
    // คีย์ของสมาชิกคือ people.id (0015) แปลงเป็นข้อความ เพื่อให้ทั้งเว็บเทียบ id แบบเดียวกัน
    const certifiedOf = new Map<string, { target: string; level: 2 | 3 }[]>();
    for (const r of ((certified.error ? [] : certified.data) ?? []) as {
      person_id: number;
      target: string;
      level: number;
    }[]) {
      const id = String(r.person_id);
      const list = certifiedOf.get(id) ?? [];
      list.push({ target: r.target, level: r.level === 3 ? 3 : 2 });
      certifiedOf.set(id, list);
    }
    const nameOf = new Map(
      (((names.error ? [] : names.data) ?? []) as NameRow[]).map((r) => [
        String(r.person_id),
        fullNameOf(r),
      ]),
    );
    const profileOf = new Map(
      ((profiles.error ? [] : profiles.data) ?? []).map((r) => [
        String(r.person_id),
        toProfile(r),
      ]),
    );
    if (posts.error || people.error) {
      console.warn(
        "[public-data] อ่าน Supabase ไม่สำเร็จ ใช้ข้อมูลในไฟล์แทน:",
        posts.error?.message ?? people.error?.message,
      );
      return fromFile();
    }
    const a = (posts.data ?? []) as PostRow[];
    const p = (people.data ?? []) as PersonRow[];
    if (a.length + p.length === 0) return fromFile();
    const all: Work[] = a.map((r) => ({
      slug: r.slug,
      kind: toKind(r.kind),
      title: r.title,
      tag: r.tag,
      event: r.event ?? undefined,
      client: r.client ?? undefined,
      date: r.date_text ?? undefined,
      detail: r.detail ?? undefined,
      image: r.cover ?? undefined,
      gallery: r.gallery ?? undefined,
    }));
    const result: PublicData = {
      source: "db",
      posts: all,
      works: all.filter((w) => w.kind !== "award"),
      awards: all.filter((w) => w.kind === "award").map(toAward),
      people: p.map((r) => ({
        id: String(r.id),
        slug: r.profilename,
        legacySlug: r.legacy_slug,
        nick: r.nickname,
        fullName: nameOf.get(String(r.id)) || undefined,
        year: toYear(r.year),
        labs: (r.labs ?? ["hardware"]).filter(
          (l): l is Lab => l === "hardware" || l === "smc",
        ),
        // รูปที่เจ้าของอัปโหลดเองมาก่อนรูปเดิมของการ์ด
        image:
          profileOf.get(String(r.id))?.photo ??
          mediaSrc(r.photo ? fixPhoto(r.photo) : null),
        profile: profileOf.get(String(r.id)),
        certified: certifiedOf.get(String(r.id)),
      })),
    };
    return result;
  } catch (e) {
    console.warn("[public-data] เรียก Supabase ไม่ได้ ใช้ข้อมูลในไฟล์แทน:", e);
    return fromFile();
  }
});
