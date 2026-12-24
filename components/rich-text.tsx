import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import { Thai } from "@/components/thai";
import { isAllowedImage } from "@/lib/media";

// แสดงข้อความของคู่มือ เขียนด้วยเครื่องหมายง่าย ๆ แบบ Markdown ชุดเล็ก ไม่ใช้ HTML จากผู้เขียนเลย
// ที่รองรับ: ## หัวข้อ, ### หัวข้อย่อย, รายการ (- หรือ 1.), `โค้ด`, **ตัวหนา**, บล็อกโค้ด (```), ลิงก์ที่ขึ้นต้นด้วย http, ลิงก์มีชื่อ [ชื่อ](https://...) และรูป ![คำอธิบาย](ลิงก์)
// thai = ห่อข้อความธรรมดาด้วย <Thai> ให้ขึ้นบรรทัดใหม่เฉพาะตรงช่องว่าง (หน้าสาธารณะใช้)
// รูปแสดงเฉพาะที่อยู่ในที่เก็บของแล็บ (isAllowedImage) รูปจากที่อื่นแสดงเป็นลิงก์แทน
type Block =
  | { t: "h2" | "h3"; text: string }
  | { t: "p"; lines: string[] }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "code"; text: string }
  | { t: "img"; alt: string; src: string };

const INLINE =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|\[([^\]\n]+)\]\((https?:\/\/[^\s)<>"']+)\)|(https?:\/\/[A-Za-z0-9][^\s<>"']*)/g;

// ข้อความธรรมดา: ห่อด้วย <Thai> โดยคงช่องว่างหัวท้ายไว้ (Thai ตัดช่องว่างหัวท้ายทิ้ง)
function plain(text: string, thai: boolean, key: number): ReactNode {
  if (!thai || !text.trim()) return text;
  const lead = /^\s/.test(text) ? " " : "";
  const tail = /\s$/.test(text) ? " " : "";
  return (
    <Fragment key={key}>
      {lead}
      <Thai>{text.trim()}</Thai>
      {tail}
    </Fragment>
  );
}

function inline(text: string, thai = false): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(plain(text.slice(last, at), thai, key++));
    let token = m[0];
    if (m[1]) out.push(<code key={key++}>{token.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    else if (m[3])
      out.push(
        <a
          key={key++}
          href={m[4]}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {thai ? <Thai>{m[3]}</Thai> : m[3]}
        </a>,
      );
    else {
      // เครื่องหมายวรรคตอนท้ายลิงก์ไม่ใช่ส่วนของลิงก์
      const tail = /[.,;:!?)\]]+$/.exec(token)?.[0] ?? "";
      if (tail) token = token.slice(0, -tail.length);
      out.push(
        <a
          key={key++}
          href={token}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {token}
        </a>,
      );
      if (tail) out.push(tail);
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push(plain(text.slice(last), thai, key++));
  return out;
}

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { t: "ul" | "ol"; items: string[] } | null = null;
  let code: string[] | null = null;
  const flush = () => {
    if (para.length) blocks.push({ t: "p", lines: para });
    if (list) blocks.push(list);
    para = [];
    list = null;
  };
  for (const raw of source.replace(/\r/g, "").split("\n")) {
    if (code) {
      if (raw.trimStart().startsWith("```")) {
        blocks.push({ t: "code", text: code.join("\n") });
        code = null;
      } else code.push(raw);
      continue;
    }
    const line = raw.trimEnd();
    if (line.trimStart().startsWith("```")) {
      flush();
      code = [];
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    const head = /^(#{1,3})\s+(.+)$/.exec(line);
    if (head) {
      flush();
      blocks.push({ t: head[1].length === 3 ? "h3" : "h2", text: head[2] });
      continue;
    }
    const img = /^!\[([^\]]*)\]\((\S+)\)$/.exec(line.trim());
    if (img) {
      flush();
      blocks.push({ t: "img", alt: img[1], src: img[2] });
      continue;
    }
    const ul = /^\s*[-*]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (ul || ol) {
      const t = ul ? "ul" : "ol";
      if (para.length || (list && list.t !== t)) flush();
      list ??= { t, items: [] };
      list.items.push((ul ?? ol)![1]);
      continue;
    }
    if (list) flush();
    para.push(line);
  }
  if (code) blocks.push({ t: "code", text: code.join("\n") });
  flush();
  return blocks;
}

export function RichText({ text, thai = false }: { text: string; thai?: boolean }) {
  const blocks = parse(text);
  if (!blocks.length) return null;
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.t === "h2") return <h2 key={i}>{inline(b.text, thai)}</h2>;
        if (b.t === "h3") return <h3 key={i}>{inline(b.text, thai)}</h3>;
        if (b.t === "code")
          return (
            <pre key={i} tabIndex={0}>
              <code>{b.text}</code>
            </pre>
          );
        if (b.t === "ul" || b.t === "ol") {
          const items = b.items.filter((x) => x.trim());
          if (!items.length) return null;
          const List = b.t;
          return (
            <List key={i}>
              {items.map((x, j) => (
                <li key={j}>{inline(x, thai)}</li>
              ))}
            </List>
          );
        }
        if (b.t === "img")
          return isAllowedImage(b.src) ? (
            <figure key={i}>
              {/* รูปย่อมาแล้วตอนอัปโหลด จึงไม่ผ่านตัวย่อรูปของ Vercel ขนาดจริงรู้ตอนโหลด CSS จึงคุมความกว้างเอง */}
              <Image
                src={b.src}
                alt={b.alt}
                width={1200}
                height={800}
                unoptimized
              />
              {b.alt ? <figcaption>{b.alt}</figcaption> : null}
            </figure>
          ) : (
            <p key={i}>{inline(b.src)}</p>
          );
        if (!("lines" in b)) return null;
        return (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j ? <br /> : null}
                {inline(l, thai)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
