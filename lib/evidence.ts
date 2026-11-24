import type { Evidence } from "@/lib/evidence-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleEvidence } from "@/lib/dev-sample";

// อ่านผลงานที่ส่งให้กรรมการประเมิน ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// กฎของตาราง (0010) เป็นตัวกรอง: เจ้าของเห็นของตัวเอง กรรมการเห็นทุกอัน คนอื่นเห็นเฉพาะที่ผ่าน
type Row = {
  id: number;
  person_slug: string;
  target: string;
  level: number;
  url: string;
  note: string;
  status: string;
  review_note: string;
  reviewer_slug: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const toEvidence = (r: Row): Evidence => ({
  id: r.id,
  person: r.person_slug,
  target: r.target,
  level: r.level === 3 ? 3 : 2,
  url: r.url,
  note: r.note,
  status:
    r.status === "approved" || r.status === "rejected" ? r.status : "pending",
  reviewNote: r.review_note,
  reviewer: r.reviewer_slug,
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
  if (opts.person) q = q.eq("person_slug", opts.person);
  if (opts.status) q = q.eq("status", opts.status);
  const { data, error } = await q;
  if (error) {
    console.warn("[evidence] อ่านไม่ได้ (รัน 0010 แล้วหรือยัง):", error.message);
    return { items: [], error: error.message };
  }
  return { items: ((data ?? []) as Row[]).map(toEvidence) };
}
