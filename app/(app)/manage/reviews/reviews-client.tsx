"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { certifyInPerson, reviewEvidence } from "@/app/(app)/evidence-actions";
import { useCatalog } from "@/components/catalog";
import { EvidenceProof } from "@/components/evidence-proof";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { Avatar, CardHead } from "@/components/ui";
import {
  EVIDENCE_LEVEL,
  STATUS_LABEL,
  targetHref,
  targetLabel,
  type Evidence,
} from "@/lib/evidence-format";
import { ALL_TRACKS } from "@/lib/derive";
import { ROOT_ID } from "@/lib/roadmaps";

// รายการผลงานรอตรวจ เก่าสุดขึ้นก่อน กรรมการกดผ่านหรือไม่ผ่าน ถ้าไม่ผ่านต้องเขียนเหตุผล
// ผลงานของตัวเองตรวจไม่ได้ ฐานข้อมูลกันไว้ด้วย
export function ReviewsClient({
  waiting,
  done,
  me,
  committee,
  leadTracks,
  dbError,
}: {
  waiting: Evidence[];
  done: Evidence[];
  me: string | null;
  committee: boolean;
  leadTracks: string[]; // สายที่คนนี้เป็นหัวหน้า (กรรมการตรวจได้ทุกเรื่องอยู่แล้ว)
  dbError?: string;
}) {
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ตรวจผลงาน</h1>
            <p className="lede">
              ดูลิงก์หรือรูปของผลงาน หรือดูสมาชิกทำต่อหน้า เทียบกับวิธีตรวจของเรื่องนั้น
              แล้วให้ผ่านหรือแจ้งว่าต้องทำอะไรเพิ่ม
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

      <InPersonForm me={me} committee={committee} leadTracks={leadTracks} />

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
        <EvidenceProof e={e} full />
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
                placeholder={
                  e.kind === "inperson"
                    ? "ผลหลังดูต่อหน้า (ต้องเขียนถ้าไม่ผ่าน)"
                    : "ความเห็นถึงเจ้าของผลงาน (ต้องเขียนถ้าไม่ผ่าน)"
                }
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

// รับรองหลังดูสมาชิกทำต่อหน้า โดยสมาชิกไม่ต้องส่งอะไรก่อน เลือกได้เฉพาะเรื่องที่ตัวเองมีสิทธิ์ตรวจ
function InPersonForm({
  me,
  committee,
  leadTracks,
}: {
  me: string | null;
  committee: boolean;
  leadTracks: string[];
}) {
  const router = useRouter();
  const { members } = useRoster();
  const catalog = useCatalog();
  const [person, setPerson] = useState("");
  const [target, setTarget] = useState("");
  const [level, setLevel] = useState<2 | 3>(2);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();

  const tracks = ALL_TRACKS.filter(
    (t) => committee || leadTracks.includes(t.id),
  );
  const send = (ev: React.FormEvent) => {
    ev.preventDefault();
    start(async () => {
      setError("");
      setSaved("");
      const res = await certifyInPerson({ person, target, level, note });
      if (res.error) return setError(res.error);
      const who = members.find((m) => m.id === person)?.nick ?? "";
      setSaved(`รับรอง ${who} เรื่อง ${targetLabel(catalog, target)} แล้ว`);
      setPerson("");
      setNote("");
      router.refresh();
    });
  };

  return (
    <section className="card" aria-labelledby="inperson-title">
      <CardHead title="รับรองหลังตรวจต่อหน้า" id="inperson-title" />
      <p className="hint">
        ใช้เมื่อดูสมาชิกทำจริงในแล็บแล้วผ่าน สมาชิกไม่ต้องส่งผลงานก่อน ระบบบันทึกชื่อผู้ตรวจและวันที่ให้
      </p>
      <form className="rv-form" onSubmit={send}>
        <label className="form__row">
          <span className="form__label">สมาชิก</span>
          <span className="pick">
            <select
              className="select"
              required
              value={person}
              onChange={(e) => setPerson(e.target.value)}
            >
              <option value="">เลือกสมาชิก</option>
              {members
                .filter((m) => m.id !== me)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nick} ({m.year})
                  </option>
                ))}
            </select>
            <Icon name="chevron" />
          </span>
        </label>
        <label className="form__row">
          <span className="form__label">เรื่องที่ตรวจ</span>
          <span className="pick">
            <select
              className="select"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              <option value="">เลือกเรื่อง</option>
              {committee ? (
                <>
                  <optgroup label="พื้นฐาน">
                    {catalog.skills
                      .filter((s) => s.group === "basic")
                      .map((s) => (
                        <option key={s.id} value={`skill:${s.id}`}>
                          {s.name}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="เฉพาะทาง">
                    {catalog.skills
                      .filter((s) => s.group !== "basic")
                      .map((s) => (
                        <option key={s.id} value={`skill:${s.id}`}>
                          {s.name}
                        </option>
                      ))}
                  </optgroup>
                </>
              ) : null}
              {tracks.map((t) => {
                const nodes = (catalog.maps[t.id]?.nodes ?? []).filter(
                  (n) => n.id !== ROOT_ID,
                );
                return nodes.length ? (
                  <optgroup key={t.id} label={`สาย ${t.name}`}>
                    {nodes.map((n) => (
                      <option key={n.id} value={`track:${t.id}:${n.id}`}>
                        {n.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
            <Icon name="chevron" />
          </span>
        </label>
        <div className="form__row">
          <span className="form__label">ระดับที่รับรอง</span>
          <div className="seg" role="radiogroup" aria-label="ระดับที่รับรอง">
            {([2, 3] as const).map((lv) => (
              <label key={lv} className="seg__opt">
                <input
                  type="radio"
                  name="inperson-level"
                  checked={level === lv}
                  onChange={() => setLevel(lv)}
                />
                <span>{EVIDENCE_LEVEL[lv]}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="form__row rv-form__note">
          <span className="form__label">บันทึกสั้น ๆ (ไม่บังคับ)</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={600}
            value={note}
            placeholder="ดูอะไร ที่ไหน ผลเป็นอย่างไร"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {error ? (
          <p className="form__error rv-form__note" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="form__ok rv-form__note" role="status">
            {saved}
          </p>
        ) : null}
        <div className="rv__acts rv-form__note">
          <button
            type="submit"
            className="btn btn--soft"
            disabled={pending}
            data-state={pending ? "loading" : undefined}
          >
            รับรอง
          </button>
        </div>
      </form>
    </section>
  );
}
