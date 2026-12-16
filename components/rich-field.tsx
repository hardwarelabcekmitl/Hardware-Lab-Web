"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { RichText } from "@/components/rich-text";

// ช่องเขียนข้อความแบบ Markdown ชุดเล็ก (components/rich-text.tsx) พร้อมปุ่มแทรกรูป แทรกลิงก์ และสลับไปดูตัวอย่าง
// ใช้ในฟอร์มอีเวนต์: รายละเอียด และข้อความหลังส่งใบสมัครสำเร็จ ค่าส่งไปกับฟอร์มทาง input ซ่อนชื่อ name
export function RichField({
  id,
  name,
  label,
  initial,
  maxLength,
  rows = 12,
  canUpload,
  upload,
  onBusy,
  emptyPreview,
  help,
}: {
  id: string;
  name: string;
  label: string;
  initial: string;
  maxLength: number;
  rows?: number;
  canUpload: boolean;
  upload: (file: File) => Promise<string>; // คืน URL ของรูป
  onBusy: (delta: 1 | -1) => void; // ฟอร์มรอให้อัปโหลดเสร็จก่อนบันทึก
  emptyPreview: string;
  help?: string;
}) {
  const [text, setText] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);

  // ตำแหน่งเคอร์เซอร์ล่าสุด จำไว้เอง เพราะกดปุ่มแทรกแล้วช่องเสียโฟกัส
  const caret = useRef<number | null>(null);
  const remember = () => {
    if (area.current) caret.current = area.current.selectionEnd;
  };

  // แทรกตรงตำแหน่งเคอร์เซอร์ รูปต้องอยู่บรรทัดของตัวเอง ลิงก์แทรกกลางประโยคได้
  // ใช้ค่าล่าสุดเสมอ เพราะรูปแทรกหลังอัปโหลดเสร็จ ระหว่างนั้นอาจพิมพ์ต่อไปแล้ว
  const jumpTo = useRef<number | null>(null);
  const insert = (piece: string, ownLine: boolean) =>
    setText((t) => {
      const at = Math.min(caret.current ?? t.length, t.length);
      const before = t.slice(0, at);
      const after = t.slice(at);
      const lead = ownLine && before && !before.endsWith("\n") ? "\n" : "";
      const tail = ownLine && !after.startsWith("\n") ? "\n" : "";
      const added = `${lead}${piece}${tail}`;
      jumpTo.current = at + added.length;
      return `${before}${added}${after}`;
    });
  // หลังแทรก กลับไปที่ช่องและวางเคอร์เซอร์หลังข้อความที่แทรก
  useLayoutEffect(() => {
    const end = jumpTo.current;
    if (end === null || !area.current) return;
    jumpTo.current = null;
    caret.current = end;
    area.current.focus();
    area.current.setSelectionRange(end, end);
  }, [text]);

  const addImage = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setBusy(true);
    onBusy(1);
    try {
      insert(`![คำอธิบายรูป](${await upload(file)})`, true);
    } catch (e) {
      setError(`${file.name}: ${e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ"}`);
    } finally {
      setBusy(false);
      onBusy(-1);
    }
  };

  return (
    <div className="form__row">
      <div className="ev-detail__head">
        <label className="form__label" htmlFor={id}>
          {label}
        </label>
        <div className="seg" role="radiogroup" aria-label={`มุมมองของ${label}`}>
          <label className="seg__opt">
            <input
              type="radio"
              name={`${id}-view`}
              checked={!preview}
              onChange={() => setPreview(false)}
            />
            <span>เขียน</span>
          </label>
          <label className="seg__opt">
            <input
              type="radio"
              name={`${id}-view`}
              checked={preview}
              onChange={() => setPreview(true)}
            />
            <span>ดูตัวอย่าง</span>
          </label>
        </div>
      </div>
      <input type="hidden" name={name} value={text} />
      {preview ? (
        <div className="ev-preview">
          {text.trim() ? <RichText text={text} /> : <p className="dash">{emptyPreview}</p>}
        </div>
      ) : (
        <>
          <textarea
            ref={area}
            className="textarea"
            id={id}
            rows={rows}
            maxLength={maxLength}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              caret.current = e.target.selectionEnd;
            }}
            onSelect={remember}
            onBlur={remember}
          />
          <div className="guide-tools">
            <label className="btn" data-state={busy ? "loading" : undefined}>
              <Icon name="image" />
              {busy ? "กำลังอัปโหลด" : "แทรกรูป"}
              <input
                className="visually-hidden"
                type="file"
                accept="image/*"
                disabled={!canUpload || busy}
                onChange={(e) => {
                  void addImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              className="btn"
              onClick={() => insert("[ชื่อลิงก์](https://)", false)}
            >
              <Icon name="link" />
              แทรกลิงก์
            </button>
          </div>
          <p className="field__help">
            {help ? `${help} ` : ""}
            รูปแทรกตรงตำแหน่งเคอร์เซอร์ ลิงก์เขียนเป็น [ชื่อลิงก์](https://...)
            เว้นบรรทัดว่างเพื่อขึ้นย่อหน้าใหม่ ## หัวข้อ ขึ้นต้นบรรทัดด้วย - เป็นรายการ
            **ตัวหนา** ดูผลได้ที่ ดูตัวอย่าง
          </p>
        </>
      )}
      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
