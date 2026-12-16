import ExcelJS from "exceljs";
import { can } from "@/lib/permissions";
import { getMember } from "@/lib/auth";
import { EDITED_COLUMN, EMAIL_COLUMN, TIME_COLUMN, answerText } from "@/lib/open-event-format";
import { getAdminEvent, getResponses } from "@/lib/open-events";
import { sampleOn } from "@/lib/sample-mode";
import { dayKey, hhmm } from "@/lib/thai-date";

// ดาวน์โหลดใบสมัครของอีเวนต์เป็นไฟล์ .xlsx เฉพาะกรรมการ
// คอลัมน์แรกคือเวลาที่ส่ง ตามด้วยช่องในฟอร์มตามลำดับ หัวตารางคือชื่อคอลัมน์ที่กรรมการตั้ง
// ช่องรูปและไฟล์เป็นลิงก์ไป /manage/events/file ซึ่งเปิดได้เฉพาะกรรมการที่เข้าสู่ระบบ (ลิงก์ไม่หมดอายุ)
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (await sampleOn())
    return new Response("ออกจาก Mockup ก่อนดาวน์โหลดข้อมูล", { status: 403 });
  const member = await getMember();
  if (!member) return new Response("ต้องเข้าสู่ระบบก่อน", { status: 401 });
  if (!can(member.perms, "events.manage"))
    return new Response("ดาวน์โหลดได้เฉพาะกรรมการ", { status: 403 });
  const { id } = await params;
  const event = await getAdminEvent(id);
  if (!event) return new Response("ไม่พบอีเวนต์นี้", { status: 404 });
  const responses = await getResponses(id);
  const origin = new URL(req.url).origin;
  // อีเวนต์ที่รับเฉพาะ KMITL มีอีเมลของผู้สมัคร
  const withEmail = event.kmitlOnly || responses.some((r) => r.email);
  const withEdited = event.allowEdit || responses.some((r) => r.updatedAt);

  const book = new ExcelJS.Workbook();
  book.created = new Date();
  const sheet = book.addWorksheet("ใบสมัคร", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = [
    { header: TIME_COLUMN, key: "_t", width: 18 },
    ...(withEdited ? [{ header: EDITED_COLUMN, key: "_u", width: 18 }] : []),
    ...(withEmail ? [{ header: EMAIL_COLUMN, key: "_e", width: 28 }] : []),
    ...event.fields.map((f) => ({
      header: f.column,
      key: f.id,
      width: f.type === "long" ? 48 : f.type === "short" || f.type === "choice" ? 24 : 30,
    })),
  ];
  sheet.getRow(1).font = { bold: true };

  for (const r of responses) {
    const row = sheet.addRow({
      _t: `${dayKey(r.createdAt)} ${hhmm(r.createdAt)}`,
      ...(withEdited
        ? { _u: r.updatedAt ? `${dayKey(r.updatedAt)} ${hhmm(r.updatedAt)}` : "" }
        : {}),
      ...(withEmail ? { _e: r.email ?? "" } : {}),
    });
    for (const f of event.fields) {
      const a = r.answers[f.id];
      const cell = row.getCell(f.id);
      if (a === undefined) continue;
      if (typeof a === "string") {
        // ค่าเป็นข้อความเสมอ ExcelJS ไม่ตีความเป็นสูตร
        cell.value = a;
        if (f.type === "long") cell.alignment = { wrapText: true, vertical: "top" };
      } else {
        cell.value = {
          text: answerText(a),
          hyperlink: `${origin}/manage/events/file?p=${encodeURIComponent(a.path)}`,
        };
        cell.font = { color: { argb: "FF1A56DB" }, underline: true };
      }
    }
  }

  const buf = await book.xlsx.writeBuffer();
  const name = `applications-${event.slug}-${dayKey(new Date())}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
