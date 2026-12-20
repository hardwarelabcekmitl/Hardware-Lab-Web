// แจ้งปัญหาการใช้เว็บและข้อเสนอแนะ (ตาราง reports ใน 0030) ชนิดข้อมูล ป้าย และตัวแปลงแถว ใช้ได้ทั้งสองฝั่ง
import { isAllowedImage } from "@/lib/media";

export type ReportKind = "bug" | "idea";
export type ReportStatus = "open" | "doing" | "done" | "wontfix";
export type Report = {
  id: number;
  by: string | null; // people.id ของคนแจ้งเป็นข้อความ null = การ์ดถูกลบไปแล้ว
  kind: ReportKind;
  page: string; // ทางของหน้าที่เจอปัญหา เช่น /inventory
  detail: string;
  photos: string[];
  agent: string; // ชนิดเบราว์เซอร์และขนาดจอ เห็นเฉพาะกรรมการ
  status: ReportStatus;
  reply: string; // คำตอบของกรรมการ
  createdAt: string;
  closedAt: string | null;
};

export const REPORT_KIND: Record<ReportKind, string> = {
  bug: "ปัญหาการใช้งาน",
  idea: "ข้อเสนอแนะ",
};
export const REPORT_STATUS: Record<ReportStatus, string> = {
  open: "รอตรวจ",
  doing: "กำลังแก้",
  done: "แก้แล้ว",
  wontfix: "ไม่แก้",
};
export const REPORT_STATUS_ORDER: ReportStatus[] = [
  "open",
  "doing",
  "done",
  "wontfix",
];
export const REPORT_LIMIT = {
  detail: 2000,
  detailMin: 5,
  page: 200,
  reply: 1000,
  photos: 3,
  agent: 300,
} as const;

export const isReportKind = (v: unknown): v is ReportKind =>
  v === "bug" || v === "idea";
export const isReportStatus = (v: unknown): v is ReportStatus =>
  v === "open" || v === "doing" || v === "done" || v === "wontfix";
export const isClosed = (s: ReportStatus) => s === "done" || s === "wontfix";

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export function toReport(r: Record<string, unknown>): Report {
  return {
    id: Number(r.id),
    by: r.person_id == null ? null : String(r.person_id),
    kind: isReportKind(r.kind) ? r.kind : "bug",
    page: text(r.page, REPORT_LIMIT.page),
    detail: text(r.detail, REPORT_LIMIT.detail),
    photos: (Array.isArray(r.photos) ? r.photos : []).filter(
      (p): p is string => typeof p === "string" && isAllowedImage(p),
    ),
    agent: text(r.agent, REPORT_LIMIT.agent),
    status: isReportStatus(r.status) ? r.status : "open",
    reply: text(r.reply, REPORT_LIMIT.reply),
    createdAt: String(r.created_at ?? ""),
    closedAt: typeof r.closed_at === "string" ? r.closed_at : null,
  };
}
