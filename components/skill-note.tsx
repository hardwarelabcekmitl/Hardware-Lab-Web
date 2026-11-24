"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSkillNote } from "@/app/(app)/members/actions";

// บันทึกสั้นของสมาชิกต่อทักษะ: ทำอะไรได้ในทักษะนั้น แสดงในหน้าทักษะและโปรไฟล์ของตัวเอง
export function SkillNote({ skill, note }: { skill: string; note: string }) {
  const router = useRouter();
  const [text, setText] = useState(note);
  const [saved, setSaved] = useState(note);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const dirty = text.trim() !== saved.trim();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await saveSkillNote({ skill, note: text }).catch(() => ({
        error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      setSaved(text);
      router.refresh();
    });
  };

  return (
    <form className="snote" onSubmit={save}>
      <label className="form__row">
        <span className="form__label">สิ่งที่ฉันทำได้ในทักษะนี้</span>
        <textarea
          className="textarea"
          rows={2}
          maxLength={300}
          value={text}
          placeholder="เช่น เคยใช้ในงานอะไร ถนัดส่วนไหน ใช้เครื่องมืออะไร"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="snote__act">
        <span className="field__help">สมาชิกทุกคนเห็นข้อความนี้</span>
        <button
          type="submit"
          className="btn btn--soft"
          disabled={!dirty || pending}
          data-state={pending ? "loading" : undefined}
        >
          บันทึก
        </button>
      </div>
    </form>
  );
}
