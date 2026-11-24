"use server";

import { mockupBlock } from "@/lib/sample-mode";
import { revalidatePath, updateTag } from "next/cache";
import { canReview, getMember, isReviewer } from "@/lib/auth";
import type { Catalog } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { dbMessage } from "@/lib/db-error";
import { MAX_EVIDENCE_PHOTOS } from "@/lib/evidence-format";
import { isAllowedImage } from "@/lib/media";
import { PUBLIC_DATA_TAG } from "@/lib/public-data";
import { createSupabaseServer } from "@/lib/supabase/server";

// ส่ง ถอน และตรวจผลงานที่ใช้ประเมินระดับทักษะ (ตาราง skill_evidence ใน 0010)
const MIGRATION = "0010_skill_evidence.sql";
type Result = { error?: string };
const fail = (
  prefix: string,
  error: { code?: string; message: string },
): Result =>
  error.code === "P0001"
    ? { error: error.message }
    : { error: dbMessage(prefix, error, MIGRATION) };
const refresh = () => {
  revalidatePath("/tracks", "layout");
  revalidatePath("/members", "layout");
  revalidatePath("/basics");
  revalidatePath("/years");
  revalidatePath("/admin/reviews");
  // ทักษะที่รับรองแล้วแสดงในหน้าโปรไฟล์สาธารณะ
  updateTag(PUBLIC_DATA_TAG);
};

// เรื่องที่ส่งได้ต้องมีจริงในรายการทักษะหรือในแผนที่ของสาย
function validTarget(catalog: Catalog, target: string) {
  const [kind, a, b] = target.split(":");
  if (kind === "skill")
    return catalog.skills.some((s) => s.id === a) && b === undefined;
  if (kind === "track")
    return Boolean(
      catalog.maps[a]?.nodes.some((n) => n.id === b && n.id !== "basics"),
    );
  return false;
}

// ช่อง photos และ kind กับฟังก์ชัน certify_in_person มาใน 0013 ก่อนรันไฟล์นั้น ส่งได้เฉพาะลิงก์
const NEEDS_0013 =
  "ส่งรูปหรือตรวจต่อหน้ายังไม่ได้ กรรมการต้องรัน 0013_evidence_photos_guides.sql ใน Supabase ก่อน";
const missing0013 = (error: { code?: string }) =>
  error.code === "PGRST204" ||
  error.code === "PGRST202" ||
  error.code === "23502";

// ส่งได้สามแบบ: ลิงก์ผลงาน รูปหลักฐาน (หรือทั้งสองอย่าง) หรือขอให้ตรวจต่อหน้า
export async function submitEvidence(input: {
  target: string;
  level: number;
  url?: string;
  photos?: string[];
  inPerson?: boolean;
  note: string;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member?.personSlug) return { error: "บัญชีนี้ยังไม่มีโปรไฟล์ ติดต่อกรรมการแล็บ" };
  if (!validTarget(await getCatalog(), String(input.target)))
    return { error: "ไม่พบเรื่องที่จะส่งผลงาน" };
  const level = input.level === 3 ? 3 : 2;
  const note = String(input.note ?? "")
    .trim()
    .slice(0, 600);
  const row: Record<string, unknown> = {
    person_slug: member.personSlug,
    target: input.target,
    level,
    note,
  };

  if (input.inPerson) {
    row.kind = "inperson";
    row.url = null;
  } else {
    const raw = String(input.url ?? "").trim();
    if (raw) {
      try {
        const u = new URL(raw);
        if (u.protocol !== "https:" && u.protocol !== "http:")
          throw new Error();
        row.url = u.toString().slice(0, 500);
      } catch {
        return { error: "ลิงก์ผลงานต้องขึ้นต้นด้วย https://" };
      }
    } else row.url = null;
    // รูปต้องอยู่ในที่เก็บของแล็บ และอยู่ในโฟลเดอร์ของคนส่งเอง
    const photos = Array.isArray(input.photos) ? input.photos : [];
    const own = `/people/${member.personSlug}/`;
    if (
      photos.length > MAX_EVIDENCE_PHOTOS ||
      photos.some(
        (p) => typeof p !== "string" || !isAllowedImage(p) || !p.includes(own),
      )
    )
      return {
        error: `แนบรูปได้ไม่เกิน ${MAX_EVIDENCE_PHOTOS} รูป และต้องอัปโหลดจากหน้านี้`,
      };
    if (photos.length) row.photos = photos;
    if (!row.url && !photos.length)
      return { error: "ใส่ลิงก์ผลงาน หรือแนบรูปอย่างน้อยหนึ่งรูป" };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("skill_evidence").insert(row);
  if (error)
    return missing0013(error)
      ? { error: NEEDS_0013 }
      : fail("ส่งไม่สำเร็จ", error);
  refresh();
  return {};
}

// กรรมการหรือหัวหน้าสายรับรองหลังดูสมาชิกทำต่อหน้า โดยสมาชิกไม่ต้องส่งอะไรก่อน
export async function certifyInPerson(input: {
  person: string;
  target: string;
  level: number;
  note: string;
}): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  const target = String(input.target);
  if (!canReview(member, target))
    return { error: "รับรองได้เฉพาะกรรมการ หรือหัวหน้าสายของหัวข้อนี้" };
  if (!validTarget(await getCatalog(), target))
    return { error: "ไม่พบเรื่องที่จะรับรอง" };
  if (!input.person) return { error: "เลือกสมาชิก" };
  if (input.person === member?.personSlug)
    return { error: "รับรองตัวเองไม่ได้ ต้องให้คนอื่นตรวจ" };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("certify_in_person", {
    p_person: String(input.person),
    p_target: target,
    p_level: input.level === 3 ? 3 : 2,
    p_note: String(input.note ?? "")
      .trim()
      .slice(0, 600),
  });
  if (error)
    return missing0013(error)
      ? { error: NEEDS_0013 }
      : fail("รับรองไม่สำเร็จ", error);
  refresh();
  return {};
}

export async function withdrawEvidence(id: number): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  if (!member) return { error: "ต้องเข้าสู่ระบบก่อน" };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("skill_evidence")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return fail("ถอนไม่สำเร็จ", error);
  if (!data?.length) return { error: "ถอนได้เฉพาะของตัวเองที่ยังไม่ผ่าน" };
  refresh();
  return {};
}

export async function reviewEvidence(
  id: number,
  approve: boolean,
  note: string,
): Promise<Result> {
  const blocked = await mockupBlock();
  if (blocked) return blocked;
  const member = await getMember();
  // ฐานข้อมูลตรวจอีกชั้นว่าหัวข้อนี้อยู่ในสายที่คนนี้ดูแลหรือไม่ (review_evidence ใน 0012)
  if (!isReviewer(member)) return { error: "ตรวจได้เฉพาะกรรมการหรือหัวหน้าสาย" };
  if (!approve && !String(note ?? "").trim())
    return {
      error: "ถ้าไม่ผ่าน ต้องเขียนเหตุผลสั้น ๆ ให้เจ้าของผลงานทราบว่าต้องทำอะไรเพิ่ม",
    };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("review_evidence", {
    p_id: id,
    p_approve: approve,
    p_note: String(note ?? "")
      .trim()
      .slice(0, 600),
  });
  if (error) return fail("บันทึกผลตรวจไม่สำเร็จ", error);
  refresh();
  return {};
}
