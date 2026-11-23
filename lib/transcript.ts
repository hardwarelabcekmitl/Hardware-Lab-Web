// อ่านรหัสวิชากับเกรดจาก transcript (PDF) ในเบราว์เซอร์ ไฟล์ไม่ถูกส่งไปไหน
//
// วิธีอ่าน: เอาข้อความแต่ละบรรทัดของ PDF มาไล่หา รหัสวิชา 8 หลัก แล้วเอาเกรดตัวสุดท้ายก่อนเจอรหัสถัดไปหรือจบบรรทัด
// transcript ของ สจล. อาจวางสองภาคการศึกษาเคียงกันในบรรทัดเดียว วิธีนี้จึงแยกตามรหัส ไม่ใช่ตามบรรทัด
// ผลลัพธ์ให้เจ้าของตรวจและแก้ก่อนบันทึกเสมอ เพราะรูปแบบ PDF อาจต่างกันไปแต่ละปี
import { GRADES, canonicalCode } from "@/lib/courses";

const GRADE_SET = new Set<string>(GRADES);

export type TranscriptRow = { code: string; grade: string; name: string };

export function gradesFromLines(lines: string[][]): TranscriptRow[] {
  const found = new Map<string, TranscriptRow>();
  for (const tokens of lines) {
    let open: string | null = null;
    let buf: string[] = [];
    let last: string | null = null;
    let lastAt = 0;
    const close = () => {
      if (open && last) {
        // ชื่อวิชา = คำระหว่างรหัสกับเกรด ตัดหน่วยกิต (ตัวเลขท้าย) ออก
        const head = buf.slice(0, lastAt);
        while (head.length && /^\d$/.test(head[head.length - 1])) head.pop();
        found.set(open, {
          code: canonicalCode(open),
          grade: last,
          name: head.join(" ").slice(0, 120),
        });
      }
      open = null;
      buf = [];
      last = null;
    };
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i].trim();
      if (/^\d{8}$/.test(t)) {
        close();
        open = t;
        continue;
      }
      if (!open) continue;
      // บาง PDF แยก "B" กับ "+" เป็นสองชิ้น
      const g =
        (t === "B" || t === "C" || t === "D") && tokens[i + 1]?.trim() === "+"
          ? `${t}+`
          : t;
      // เอาเกรดตัวสุดท้ายก่อนรหัสถัดไป เพราะชื่อวิชาอาจมีตัวอักษรที่หน้าตาเหมือนเกรด เช่น PROGRAMMING IN C
      if (GRADE_SET.has(g)) {
        last = g;
        lastAt = buf.length;
      }
      buf.push(t);
    }
    close();
  }
  return [...found.values()];
}

export async function readTranscript(file: File): Promise<TranscriptRow[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() })
    .promise;
  const lines: string[][] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3);
      const list = rows.get(y) ?? [];
      // ข้อความหนึ่งชิ้นอาจมีหลายคำ แยกตามช่องว่าง
      item.str
        .split(/\s+/)
        .filter(Boolean)
        .forEach((s, k) => list.push({ x: item.transform[4] + k * 0.01, s }));
      rows.set(y, list);
    }
    [...rows.keys()]
      .sort((a, b) => b - a)
      .forEach((y) =>
        lines.push(
          rows
            .get(y)!
            .sort((a, b) => a.x - b.x)
            .map((t) => t.s),
        ),
      );
  }
  await doc.cleanup();
  return gradesFromLines(lines);
}
