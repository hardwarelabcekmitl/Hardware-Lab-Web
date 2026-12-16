import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleNotes } from "@/lib/dev-sample";

// กระทู้คุยของแต่ละเรื่อง แบบห้องแชต (ตาราง notes ใน 0008_courses_grades_notes.sql)
// target: 'course:<รหัสวิชา>', 'basic:<รหัสทักษะ>', 'track:<สาย>:<โหนด>'
// parent_id ว่าง = โพสต์, มีค่า = คำตอบในเธรดของโพสต์นั้น
// ประกาศของกรรมการบนหน้าแรก ตั้งได้เฉพาะกรรมการ ทุกคนตอบในเธรดได้ (กฎใน 0011)
export const ANNOUNCE = "lab:announce";

export type Note = {
  id: number;
  target: string;
  parent_id: number | null;
  body: string;
  author: string;
  author_id: string | null; // id ของการ์ดผู้เขียน (people.id เป็นข้อความ)
  author_nick: string;
  created_at: string;
};

// โหลดทุกความเห็นที่ target ขึ้นต้นด้วย prefix เช่น 'course:' หรือ 'track:embedded:'
export async function getNotes(prefix: string): Promise<Note[]> {
  if (await sampleOn()) return sampleNotes(prefix);
  if (!hasSupabase) return [];
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("notes")
    .select(
      "id, target, parent_id, body, author, author_id, author_nick, created_at",
    )
    .like("target", `${prefix}%`)
    .order("created_at", { ascending: true });
  if (error) console.warn("[notes] อ่านไม่ได้ (รัน 0008 แล้วหรือยัง):", error.message);
  return (data ?? []).map((n) => ({
    ...n,
    author_id: n.author_id == null ? null : String(n.author_id),
  })) as Note[];
}

export const groupByTarget = (notes: Note[]) => {
  const m: Record<string, Note[]> = {};
  notes.forEach((n) => (m[n.target] ??= []).push(n));
  return m;
};
