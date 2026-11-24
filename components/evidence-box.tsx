"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitEvidence, withdrawEvidence } from "@/app/(app)/evidence-actions";
import { EvidenceProof } from "@/components/evidence-proof";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import {
  EVIDENCE_LEVEL,
  MAX_EVIDENCE_PHOTOS,
  STATUS_LABEL,
  type Evidence,
} from "@/lib/evidence-format";
import { uploadImage } from "@/lib/upload";

// ส่งผลงานของเรื่องหนึ่งให้กรรมการประเมิน และดูผลตรวจของตัวเอง
// ส่งได้สามแบบ: ลิงก์ที่เปิดดูได้ รูปถ่ายของงาน (งานบัดกรีหรือต่อวงจรไม่มีลิงก์) หรือขอให้กรรมการตรวจต่อหน้า
export function EvidenceBox({
  target,
  mine,
  canSubmit,
}: {
  target: string;
  mine: Evidence[];
  canSubmit: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<2 | 3>(2);
  const [mode, setMode] = useState<"work" | "inperson">("work");
  const [url, setUrl] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState("");
  const { meId } = useRoster();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const approved = mine
    .filter((e) => e.status === "approved")
    .reduce((m, e) => Math.max(m, e.level), 0);
  const waiting = mine.some((e) => e.status === "pending");
  const waitingInPerson = mine.some(
    (e) => e.status === "pending" && e.kind === "inperson",
  );
  const summary = approved
    ? `กรรมการรับรองแล้ว: ${EVIDENCE_LEVEL[approved as 2 | 3]}`
    : waiting
      ? waitingInPerson
        ? "ขอตรวจต่อหน้าแล้ว รอกรรมการนัด"
        : "ส่งแล้ว รอกรรมการตรวจ"
      : "ยังไม่ได้ส่งผลงาน";

  // รูปถูกย่อในเครื่องแล้วเก็บในโฟลเดอร์ของคนส่งเอง (กฎของ Storage ให้อัปโหลดได้เฉพาะโฟลเดอร์ตัวเอง)
  const addPhotos = async (files: FileList | null) => {
    if (!files?.length || !meId) return;
    setError("");
    setUploading(true);
    try {
      const room = MAX_EVIDENCE_PHOTOS - photos.length;
      const added: string[] = [];
      for (const f of [...files].slice(0, room))
        added.push(await uploadImage(f, `people/${meId}/evidence`, 1600));
      setPhotos((p) => [...p, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await submitEvidence(
        mode === "inperson"
          ? { target, level, inPerson: true, note }
          : { target, level, url, photos, note },
      );
      if (res.error) return setError(res.error);
      setUrl("");
      setPhotos([]);
      setNote("");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="ev">
      <p
        className={`ev__summary${approved ? " is-ok" : waiting ? " is-wait" : ""}`}
      >
        <Icon
          name={approved ? "check" : waiting ? "clock" : "circle"}
          className="icon--sm"
        />
        {summary}
      </p>

      {mine.length ? (
        <ul className="ev__list">
          {mine.map((e) => (
            <li key={e.id} className="ev__item">
              <span className="ev__line">
                <EvidenceProof e={e} />
                <span className="ev__meta">
                  ขอระดับ{EVIDENCE_LEVEL[e.level]}{" "}
                  <span className={`ev__status ev__status--${e.status}`}>
                    {STATUS_LABEL[e.status]}
                  </span>
                </span>
                {e.status !== "approved" ? (
                  <button
                    type="button"
                    className="more-link ev__withdraw"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const res = await withdrawEvidence(e.id);
                        if (res.error) setError(res.error);
                        else router.refresh();
                      })
                    }
                  >
                    ถอน
                  </button>
                ) : null}
              </span>
              {e.reviewNote ? (
                <span className="ev__review">กรรมการ: {e.reviewNote}</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {canSubmit && !open ? (
        <button
          type="button"
          className="btn ev__open"
          onClick={() => setOpen(true)}
        >
          <Icon name="upload" />
          ส่งผลงานให้กรรมการตรวจ
        </button>
      ) : null}

      {open ? (
        <form className="ev__form" onSubmit={send}>
          <div className="seg" role="radiogroup" aria-label="วิธีตรวจ">
            {(
              [
                ["work", "ส่งงาน"],
                ["inperson", "ขอตรวจต่อหน้า"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="seg__opt">
                <input
                  type="radio"
                  name={`ev-mode-${target}`}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div className="seg" role="radiogroup" aria-label="ระดับที่ขอ">
            {([2, 3] as const).map((lv) => (
              <label key={lv} className="seg__opt">
                <input
                  type="radio"
                  name={`ev-${target}`}
                  checked={level === lv}
                  onChange={() => setLevel(lv)}
                />
                <span>{EVIDENCE_LEVEL[lv]}</span>
              </label>
            ))}
          </div>
          {mode === "work" ? (
            <>
              <input
                className="input"
                type="url"
                inputMode="url"
                value={url}
                placeholder="ลิงก์ผลงาน https:// (ไม่บังคับถ้าแนบรูป)"
                aria-label="ลิงก์ผลงาน"
                onChange={(e) => setUrl(e.target.value)}
              />
              <div className="ev__photos">
                {photos.map((p, i) => (
                  <span key={p} className="ev__photo">
                    <Image src={p} alt="" width={72} height={72} unoptimized />
                    <button
                      type="button"
                      className="ev__photo-x"
                      aria-label={`นำรูปที่ ${i + 1} ออก`}
                      onClick={() =>
                        setPhotos((list) => list.filter((x) => x !== p))
                      }
                    >
                      <Icon name="x" className="icon--sm" />
                    </button>
                  </span>
                ))}
                {photos.length < MAX_EVIDENCE_PHOTOS ? (
                  <label
                    className="btn ev__add"
                    data-state={uploading ? "loading" : undefined}
                  >
                    <Icon name="image" />
                    {uploading ? "กำลังอัปโหลด" : "แนบรูป"}
                    <input
                      className="visually-hidden"
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploading}
                      onChange={(e) => {
                        void addPhotos(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : null}
              </div>
              <p className="field__help">
                แนบได้ไม่เกิน {MAX_EVIDENCE_PHOTOS} รูป ถ่ายให้เห็นจุดที่ต้องตรวจชัด เช่น
                รอยบัดกรีทั้งสองด้านของแผ่น
              </p>
            </>
          ) : (
            <p className="field__help">
              กรรมการหรือหัวหน้าสายจะนัดดูตอนทำจริงในแล็บ แล้วบันทึกผลในเว็บ
            </p>
          )}
          <textarea
            className="textarea"
            rows={2}
            maxLength={600}
            value={note}
            placeholder={
              mode === "work"
                ? "ทำอะไร ใช้อะไร ต้องการให้กรรมการดูส่วนใด"
                : "วันและเวลาที่สะดวกมาแล็บ"
            }
            aria-label={mode === "work" ? "อธิบายผลงาน" : "วันและเวลาที่สะดวก"}
            onChange={(e) => setNote(e.target.value)}
          />
          {error ? (
            <p className="form__error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="ev__acts">
            <button
              type="button"
              className="btn"
              onClick={() => setOpen(false)}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="btn btn--soft"
              disabled={pending || uploading}
              data-state={pending ? "loading" : undefined}
            >
              {mode === "work" ? "ส่ง" : "ขอตรวจ"}
            </button>
          </div>
        </form>
      ) : error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
