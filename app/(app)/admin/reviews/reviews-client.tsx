"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reviewEvidence } from "@/app/(app)/evidence-actions";
import { useCatalog } from "@/components/catalog";
import { useRoster } from "@/components/roster";
import { Avatar, CardHead } from "@/components/ui";
import {
  EVIDENCE_LEVEL,
  STATUS_LABEL,
  targetHref,
  targetLabel,
  type Evidence,
} from "@/lib/evidence-format";

// รายการผลงานรอตรวจ เก่าสุดขึ้นก่อน กรรมการกดผ่านหรือไม่ผ่าน ถ้าไม่ผ่านต้องเขียนเหตุผล
// ผลงานของตัวเองตรวจไม่ได้ ฐานข้อมูลกันไว้ด้วย
export function ReviewsClient({
  waiting,
  done,
  me,
  dbError,
}: {
  waiting: Evidence[];
  done: Evidence[];
  me: string | null;
  dbError?: string;
}) {
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ตรวจผลงาน</h1>
            <p className="lede">
              เปิดลิงก์ดูผลงาน เทียบกับวิธีตรวจของทักษะนั้น แล้วให้ผ่านหรือแจ้งว่าต้องทำอะไรเพิ่ม
            </p>
          </div>
        </div>
      </section>
      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}

      <section className="card" aria-labelledby="wait-title">
        <CardHead title="รอตรวจ" id="wait-title">
          <span className="count">{waiting.length}</span>
        </CardHead>
        {waiting.length ? (
          <ul className="rv-list">
            {waiting.map((e) => (
              <ReviewRow key={e.id} e={e} own={e.person === me} />
            ))}
          </ul>
        ) : (
          <p className="dash">ไม่มีผลงานรอตรวจ</p>
        )}
      </section>

      {done.length ? (
        <section className="card" aria-labelledby="done-title">
          <CardHead title="ตรวจแล้วล่าสุด" id="done-title" />
          <ul className="rv-list">
            {done.map((e) => (
              <ReviewRow key={e.id} e={e} own={e.person === me} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ReviewRow({ e, own }: { e: Evidence; own: boolean }) {
  const router = useRouter();
  const { members } = useRoster();
  const catalog = useCatalog();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const who = members.find((m) => m.id === e.person);
  const reviewer = e.reviewer ? members.find((m) => m.id === e.reviewer) : null;
  const decide = (approve: boolean) =>
    start(async () => {
      setError("");
      const res = await reviewEvidence(e.id, approve, note);
      if (res.error) setError(res.error);
      else router.refresh();
    });

  return (
    <li className="rv">
      <div className="rv__who">
        {who ? <Avatar member={who} /> : null}
        <span>
          <Link href={`/members/${e.person}`} className="rv__name">
            {who?.nick ?? e.person}
          </Link>
          <span className="rv__meta">{who?.year}</span>
        </span>
      </div>
      <div className="rv__main">
        <p className="rv__target">
          <Link href={targetHref(e.target)}>
            {targetLabel(catalog, e.target)}
          </Link>
          <span className="rv__level">ขอระดับ{EVIDENCE_LEVEL[e.level]}</span>
          {e.status !== "pending" ? (
            <span className={`ev__status ev__status--${e.status}`}>
              {STATUS_LABEL[e.status]}
            </span>
          ) : null}
        </p>
        <a
          className="rv__url"
          href={e.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {e.url}
        </a>
        {e.note ? <p className="rv__note">{e.note}</p> : null}
        {e.status === "pending" ? (
          own ? (
            <p className="hint">ผลงานของคุณเอง ต้องให้กรรมการคนอื่นตรวจ</p>
          ) : (
            <div className="rv__decide">
              <textarea
                className="textarea"
                rows={2}
                maxLength={600}
                value={note}
                placeholder="ความเห็นถึงเจ้าของผลงาน (ต้องเขียนถ้าไม่ผ่าน)"
                aria-label="ความเห็นถึงเจ้าของผลงาน"
                onChange={(x) => setNote(x.target.value)}
              />
              {error ? (
                <p className="form__error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="rv__acts">
                <button
                  type="button"
                  className="btn"
                  disabled={pending}
                  onClick={() => decide(false)}
                >
                  ยังไม่ผ่าน
                </button>
                <button
                  type="button"
                  className="btn btn--soft"
                  disabled={pending}
                  onClick={() => decide(true)}
                  data-state={pending ? "loading" : undefined}
                >
                  ผ่าน
                </button>
              </div>
            </div>
          )
        ) : (
          <p className="rv__note">
            {reviewer ? `ตรวจโดย ${reviewer.nick}` : "ตรวจแล้ว"}
            {e.reviewNote ? `: ${e.reviewNote}` : ""}
          </p>
        )}
      </div>
    </li>
  );
}
