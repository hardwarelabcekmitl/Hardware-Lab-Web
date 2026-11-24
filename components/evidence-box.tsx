"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitEvidence, withdrawEvidence } from "@/app/(app)/evidence-actions";
import { Icon } from "@/components/icons";
import {
  EVIDENCE_LEVEL,
  STATUS_LABEL,
  type Evidence,
} from "@/lib/evidence-format";

// ส่งผลงานของเรื่องหนึ่งให้กรรมการประเมิน และดูผลตรวจของตัวเอง
// ผลงาน = ลิงก์ที่เปิดดูได้ (GitHub คลิป รูปใน Drive) ไม่รับไฟล์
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
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const approved = mine
    .filter((e) => e.status === "approved")
    .reduce((m, e) => Math.max(m, e.level), 0);
  const waiting = mine.some((e) => e.status === "pending");
  const summary = approved
    ? `กรรมการรับรองแล้ว: ${EVIDENCE_LEVEL[approved as 2 | 3]}`
    : waiting
      ? "ส่งแล้ว รอกรรมการตรวจ"
      : "ยังไม่ได้ส่งผลงาน";

  const host = (u: string) => {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return u;
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await submitEvidence({ target, level, url, note });
      if (res.error) return setError(res.error);
      setUrl("");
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
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {host(e.url)}
                </a>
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
          <input
            className="input"
            type="url"
            inputMode="url"
            required
            value={url}
            placeholder="ลิงก์ผลงาน https://"
            aria-label="ลิงก์ผลงาน"
            onChange={(e) => setUrl(e.target.value)}
          />
          <textarea
            className="textarea"
            rows={2}
            maxLength={600}
            value={note}
            placeholder="ทำอะไร ใช้อะไร ต้องการให้กรรมการดูส่วนใด"
            aria-label="อธิบายผลงาน"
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
              disabled={pending}
              data-state={pending ? "loading" : undefined}
            >
              ส่ง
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
