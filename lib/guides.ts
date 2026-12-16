import { sampleGuides } from "@/lib/dev-sample";
import { GUIDE_KIND, type Guide, type GuideKind } from "@/lib/guide-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// อ่านคลังความรู้ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น กฎของตาราง (0013) กรองให้: คู่มือเฉพาะกรรมการ สมาชิกทั่วไปไม่เห็น
type Row = {
  id: number;
  title: string;
  kind: string;
  audience: string;
  about: string | null;
  summary: string;
  body?: string;
  author_id: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
};
const LIST =
  "id, title, kind, audience, about, summary, author_id, updated_by, created_at, updated_at";

const toGuide = (r: Row): Guide => ({
  id: r.id,
  title: r.title,
  kind: (r.kind in GUIDE_KIND ? r.kind : "howto") as GuideKind,
  audience: r.audience === "committee" ? "committee" : "members",
  about: r.about,
  summary: r.summary,
  body: r.body ?? "",
  author: r.author_id == null ? null : String(r.author_id),
  updatedBy: r.updated_by == null ? null : String(r.updated_by),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

// รายการคู่มือ ใหม่สุดขึ้นก่อน ไม่โหลดเนื้อหา
export async function getGuides(): Promise<{ items: Guide[]; error?: string }> {
  if (await sampleOn())
    return { items: (await sampleGuides()).map((g) => ({ ...g, body: "" })) };
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("guides")
    .select(LIST)
    .order("updated_at", { ascending: false });
  if (error) {
    console.warn("[guides] อ่านไม่ได้ (รัน 0013 แล้วหรือยัง):", error.message);
    return { items: [], error: error.message };
  }
  return { items: ((data ?? []) as Row[]).map(toGuide) };
}

export async function getGuide(id: number): Promise<Guide | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  if (await sampleOn())
    return (await sampleGuides()).find((g) => g.id === id) ?? null;
  if (!hasSupabase) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("guides")
    .select(`${LIST}, body`)
    .eq("id", id)
    .maybeSingle();
  return data ? toGuide(data as Row) : null;
}
