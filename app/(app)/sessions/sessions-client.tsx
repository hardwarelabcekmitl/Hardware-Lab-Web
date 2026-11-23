"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { SessionCard } from "@/components/session-card";
import { CardHead, GapLegend, GapList } from "@/components/ui";
import { SKILLS } from "@/lib/data";
import type { GapRow } from "@/lib/derive";
import { isUpcoming, type SessionItem } from "@/lib/session-format";
import { createSession, type SessionInput } from "./actions";

const LENGTHS = [60, 90, 120, 180, 240];

// วันพรุ่งนี้ตามเวลาไทย ใช้เป็นค่าเริ่มของฟอร์ม
const tomorrow = () =>
  new Date(Date.now() + 864e5).toLocaleDateString("en-CA", {
    timeZone: "Asia/Bangkok",
  });

export function SessionsClient({
  items,
  ready,
  committee,
  canOpen,
  dbError,
  now,
}: {
  now: number;
  items: SessionItem[];
  ready: GapRow[];
  committee: boolean;
  canOpen: boolean;
  dbError?: string;
}) {
  const [form, setForm] = useState<SessionInput | null>(null);
  const upcoming = items.filter((s) => isUpcoming(s, now));
  const past = items.filter((s) => !isUpcoming(s, now)).reverse();

  const open = (topic = "") =>
    setForm({
      title: topic
        ? `สอน${SKILLS.find((s) => `skill:${s.id}` === topic)?.name ?? ""}`
        : "",
      topic,
      detail: "",
      date: tomorrow(),
      time: "13:00",
      minutes: 120,
      place: "",
      seats: 10,
    });

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <div>
              <h1>รอบสอน</h1>
              <p className="lede">
                รุ่นพี่เปิดรอบสอนลงมือทำ น้องลงชื่อ หลังรอบคนสอนเช็กชื่อ คนที่มาได้ระดับ
                &quot;กำลังเรียน&quot; ในเรื่องนั้นให้เอง
              </p>
            </div>
          </div>
          <button
            className="btn btn--primary"
            type="button"
            disabled={!canOpen || Boolean(dbError)}
            onClick={() => open()}
          >
            <Icon name="calendar" />
            เปิดรอบสอน
          </button>
        </section>

        {dbError ? (
          <p className="form__error" role="alert">
            {dbError}
          </p>
        ) : null}

        <section className="card" aria-labelledby="up-title">
          <CardHead title="กำลังจะมา" id="up-title">
            <span className="count">
              {upcoming.filter((s) => s.status === "open").length}
            </span>
          </CardHead>
          {upcoming.length ? (
            <ul className="sess-list">
              {upcoming.map((s) => (
                <SessionCard key={s.id} s={s} committee={committee} now={now} />
              ))}
            </ul>
          ) : (
            <div className="empty">
              <h3>ยังไม่มีรอบสอน</h3>
              <p>ใครทำเรื่องไหนได้ เปิดรอบสอนน้องได้เลย ดูด้านข้างว่าเรื่องไหนมีคนรอเรียน</p>
            </div>
          )}
        </section>

        {past.length ? (
          <section className="card" aria-labelledby="past-title">
            <CardHead title="ที่ผ่านมา" id="past-title">
              <span className="count">{past.length}</span>
            </CardHead>
            <p className="hint">คนสอนเช็กชื่อย้อนหลังได้ภายใน 60 วัน</p>
            <ul className="sess-list">
              {past.map((s) => (
                <SessionCard key={s.id} s={s} committee={committee} now={now} />
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="card side" aria-labelledby="ready-title">
        <CardHead title="เรื่องที่ควรเปิดรอบ" id="ready-title">
          <GapLegend />
        </CardHead>
        {ready.length ? (
          <>
            <GapList
              rows={ready}
              onPick={
                canOpen && !dbError ? (id) => open(`skill:${id}`) : undefined
              }
            />
            {canOpen && !dbError ? (
              <p className="hint">กดเรื่องไหน จะเปิดฟอร์มเปิดรอบเรื่องนั้นให้</p>
            ) : null}
          </>
        ) : (
          <p className="side__none">ยังไม่มีเรื่องที่มีทั้งคนอยากเรียนและคนสอนได้</p>
        )}
      </aside>

      {form ? (
        <SessionForm
          initial={form}
          committee={committee}
          onClose={() => setForm(null)}
        />
      ) : null}
    </>
  );
}

function SessionForm({
  initial,
  committee,
  onClose,
}: {
  initial: SessionInput;
  committee: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { members, meId } = useRoster();
  const dlg = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState<SessionInput>({
    ...initial,
    host: meId ?? undefined,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof SessionInput>(k: K, v: SessionInput[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const el = dlg.current;
    if (el && !el.open) el.showModal();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await createSession(f).catch(() => ({
      error: "เปิดรอบไม่สำเร็จ ลองใหม่อีกครั้ง",
    }));
    setSaving(false);
    if (res.error) return setError(res.error);
    router.refresh();
    onClose();
  };

  return (
    <dialog
      className="dialog"
      ref={dlg}
      aria-labelledby="sf-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog__head">
          <h2 id="sf-title">เปิดรอบสอน</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body form sf">
          <label className="form__row">
            <span className="form__label">เรื่อง</span>
            <span className="pick">
              <select
                className="select"
                value={f.topic}
                onChange={(e) => set("topic", e.target.value)}
              >
                <option value="">เรื่องอื่น (ไม่ผูกกับทักษะ)</option>
                <optgroup label="พื้นฐาน">
                  {SKILLS.filter((s) => s.group === "basic").map((s) => (
                    <option key={s.id} value={`skill:${s.id}`}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="เฉพาะทาง">
                  {SKILLS.filter((s) => s.group === "special").map((s) => (
                    <option key={s.id} value={`skill:${s.id}`}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <Icon name="chevron" />
            </span>
            <span className="field__help">
              ผูกกับทักษะ แล้วคนที่มาเรียนจริงจะได้ระดับ &quot;กำลังเรียน&quot;
              ในทักษะนั้นตอนเช็กชื่อ
            </span>
          </label>

          <label className="form__row">
            <span className="form__label">ชื่อรอบ</span>
            <input
              className="input"
              required
              minLength={3}
              maxLength={100}
              value={f.title}
              placeholder="เช่น บัดกรี header ให้สวยใน 1 ชั่วโมง"
              onChange={(e) => set("title", e.target.value)}
            />
          </label>

          <div className="form__two sf__when">
            <label className="form__row">
              <span className="form__label">วันที่</span>
              <input
                className="input"
                type="date"
                required
                value={f.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">เริ่มกี่โมง</span>
              <input
                className="input"
                type="time"
                required
                value={f.time}
                onChange={(e) => set("time", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">ยาว</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.minutes}
                  onChange={(e) => set("minutes", Number(e.target.value))}
                >
                  {LENGTHS.map((m) => (
                    <option key={m} value={m}>
                      {m % 60
                        ? `${Math.floor(m / 60)} ชม. ${m % 60} นาที`
                        : `${m / 60} ชม.`}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
            </label>
          </div>

          <div className="form__two">
            <label className="form__row">
              <span className="form__label">สถานที่</span>
              <input
                className="input"
                maxLength={120}
                value={f.place}
                placeholder="เช่น ห้องแล็บ หรือ Discord"
                onChange={(e) => set("place", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">รับได้กี่คน</span>
              <input
                className="input"
                type="number"
                min={1}
                max={100}
                required
                value={f.seats}
                onChange={(e) => set("seats", Number(e.target.value))}
              />
            </label>
          </div>

          <label className="form__row">
            <span className="form__label">รายละเอียด</span>
            <textarea
              className="textarea"
              rows={3}
              maxLength={1500}
              value={f.detail}
              placeholder="จะสอนอะไร ต้องเตรียมอะไรมา (โน้ตบุ๊กลงโปรแกรมอะไร) ต้องรู้อะไรมาก่อน"
              onChange={(e) => set("detail", e.target.value)}
            />
          </label>

          {committee ? (
            <label className="form__row">
              <span className="form__label">คนสอน</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.host ?? ""}
                  onChange={(e) => set("host", e.target.value || undefined)}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nick} ({m.year})
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
              <span className="field__help">กรรมการเปิดรอบแทนคนสอนได้</span>
            </label>
          ) : null}
        </div>
        {error ? (
          <p className="form__error dialog__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog__foot">
          <button className="btn" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={saving}
            data-state={saving ? "loading" : undefined}
          >
            {saving ? "กำลังเปิดรอบ" : "เปิดรอบ"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
