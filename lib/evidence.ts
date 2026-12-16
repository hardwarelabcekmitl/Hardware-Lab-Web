import type { Evidence } from "@/lib/evidence-format";
import { isAllowedImage } from "@/lib/media";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleEvidence } from "@/lib/dev-sample";

// อ่านผลงานที่ส่งให้กรรมการประเมิน ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// กฎของตาราง (0010) เป็นตัวกรอง: เจ้าของเห็นของตัวเอง กรรมการเห็นทุกอัน คนอื่นเห็นเฉพาะที่ผ่าน
type Row = {
  id: number;
  person_id: number;
  target: string;
  level: number;
  url: string | null;
  // สองช่องนี้มาใน 0013 ก่อนรันจะไม่มีในแถว
  photos?: string[] | null;
  kind?: string | null;
  note: string;
  status: string;
  review_note: string;
  reviewer_id: number | null;
  created_at: string;
  reviewed_at: string | null;
};

const toEvidence = (r: Row): Evidence => ({
  id: r.id,
  person: String(r.person_id),
  target: r.target,
  level: r.level === 3 ? 3 : 2,
  kind: r.kind === "inperson" ? "inperson" : "work",
  url: r.url ?? "",
  // แสดงเฉพาะรูปที่อยู่ในที่เก็บของแล็บ แถวที่ใส่ลิงก์รูปจากที่อื่นมาเองจะไม่ถูกโหลด
  photos: (r.photos ?? []).filter(
    (p) => typeof p === "string" && isAllowedImage(p),
  ),
  note: r.note,
  status:
    r.status === "approved" || r.status === "rejected" ? r.status : "pending",
  reviewNote: r.review_note,
  reviewer: r.reviewer_id == null ? null : String(r.reviewer_id),
  createdAt: r.created_at,
  reviewedAt: r.reviewed_at,
});

// prefix เช่น 'track:embedded:' หรือ 'skill:' ไม่ใส่ = ทุกเรื่อง
// status: กรองเฉพาะสถานะ เช่น หน้าตรวจของกรรมการขอแค่ 'pending'
export async function getEvidence(
  opts: { prefix?: string; person?: string; status?: Evidence["status"] } = {},
): Promise<{ items: Evidence[]; error?: string }> {
  if (await sampleOn()) return { items: await sampleEvidence(opts) };
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  let q = supabase
    .from("skill_evidence")
    .select("*")
    .order("created_at", { ascending: false });
  if (opts.prefix) q = q.like("target", `${opts.prefix}%`);
  if (opts.person) q = q.eq("person_id", opts.person);
  if (opts.status) q = q.eq("status", opts.status);
  const { data, error } = await q;
  if (error) {
    console.warn("[evidence] อ่านไม่ได้ (รัน 0010 แล้วหรือยัง):", error.message);
    return { items: [], error: error.message };
  }
  return { items: ((data ?? []) as Row[]).map(toEvidence) };
}
