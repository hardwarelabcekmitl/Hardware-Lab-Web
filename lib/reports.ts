import type { InboxItem } from "@/lib/inbox";
import { REPORT_STATUS, toReport, type Report } from "@/lib/report-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// รายการแจ้งปัญหาและข้อเสนอแนะสำหรับหน้า /report ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// สมาชิกที่เข้าสู่ระบบอ่านได้ทุกรายการ (กฎของตาราง reports ใน 0030) Mockup และโหมดตัวอย่างคืนข้อมูลสมมติ
export async function getReports(): Promise<{
  items: Report[];
  error?: string;
}> {
  if (await sampleOn()) {
    const { sampleReports } = await import("@/lib/dev-sample");
    return { items: await sampleReports() };
  }
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return { items: [], error: error.message };
  return { items: (data ?? []).map(toReport) };
}

const RECENT_DAYS = 14;

// เรื่องแจ้งปัญหาที่ควรขึ้นในกระดิ่ง: กรรมการเห็นจำนวนที่รอตรวจ คนแจ้งเห็นเมื่อเรื่องของตัวเองมีความคืบหน้า
export async function getReportInbox(opts: {
  meId: string | null;
  committee: boolean;
  now: number;
}): Promise<InboxItem[]> {
  const { items } = await getReports();
  const out: InboxItem[] = [];
  const open = items.filter((r) => r.status === "open");
  if (opts.committee && open.length)
    out.push({
      key: "report-open",
      icon: "flag",
      text: `มีเรื่องแจ้งปัญหารอตรวจ ${open.length} เรื่อง`,
      href: "/report",
      tone: "warn",
    });
  for (const r of items) {
    if (!opts.meId || r.by !== opts.meId || r.status === "open") continue;
    const at = new Date(r.closedAt ?? r.createdAt).getTime();
    if (opts.now - at > RECENT_DAYS * 864e5) continue;
    out.push({
      key: `report-mine${r.id}`,
      icon: "flag",
      text: `เรื่องที่คุณแจ้ง: ${REPORT_STATUS[r.status]}`,
      sub: r.detail.slice(0, 60),
      href: "/report",
      tone: r.status === "done" ? "ok" : undefined,
    });
  }
  return out;
}
