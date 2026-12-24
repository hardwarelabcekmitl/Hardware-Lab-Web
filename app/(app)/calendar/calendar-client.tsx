"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { MonthGrid } from "@/components/month-grid";
import { CardHead } from "@/components/ui";
import {
  CAL_KIND,
  byDay,
  monthGrid,
  monthLabel,
  monthOf,
  timeText,
  type CalItem,
} from "@/lib/calendar";
import { EVENT_KIND, type EventKind, type LabEvent } from "@/lib/event-format";
import {
  dateParts,
  dayKey,
  googleCalendarUrl,
  hhmm,
} from "@/lib/thai-date";
import { deleteEvent, saveEvent, type EventInput } from "./actions";

// ปฏิทินรายเดือน: ตารางด้านบนบอกว่าวันไหนมีอะไร รายการด้านล่างบอกรายละเอียดของแต่ละวัน
// บนจอแคบ ช่องของตารางแสดงแค่จุดบอกจำนวน กดวันแล้วเลื่อนไปที่รายการของวันนั้น
// สีไม่ใช่ตัวบอกชนิดอย่างเดียว ทุกรายการมีชื่อชนิดกำกับ

const blank = (date: string): EventInput => ({
  title: "",
  kind: "activity",
  allDay: false,
  date,
  time: "13:00",
  endDate: "",
  endTime: "",
  place: "",
  detail: "",
});
const fromEvent = (e: LabEvent): EventInput => ({
  id: e.id,
  title: e.title,
  kind: e.kind,
  allDay: e.allDay,
  date: dayKey(e.startsAt),
  time: e.allDay ? "13:00" : hhmm(e.startsAt),
  endDate:
    e.endsAt && dayKey(e.endsAt) !== dayKey(e.startsAt) ? dayKey(e.endsAt) : "",
  endTime: e.endsAt && !e.allDay ? hhmm(e.endsAt) : "",
  place: e.place,
  detail: e.detail,
});

export function CalendarClient({
  month,
  now,
  items,
  committee,
  dbError,
}: {
  month: string;
  now: number;
  items: CalItem[];
  committee: boolean;
  dbError?: string;
}) {
  const [form, setForm] = useState<EventInput | null>(null);
  const grid = monthGrid(month);
  const days = byDay(items);
  const today = dayKey(now);
  const thisMonth = monthOf(now);
  const agenda = grid.weeks
    .flat()
    .filter((d) => d.inMonth && days[d.key]?.length);

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ปฏิทินแล็บ</h1>
            <p className="lede">
              กิจกรรม ประชุม วันปิดแล็บ รอบสอน และกำหนดส่งของงาน รวมไว้ในที่เดียว
            </p>
          </div>
        </div>
        {committee ? (
          <button
            className="btn btn--primary"
            type="button"
            disabled={Boolean(dbError)}
            onClick={() =>
              setForm(blank(month === thisMonth ? today : grid.first))
            }
          >
            <Icon name="plus" />
            เพิ่มในปฏิทิน
          </button>
        ) : null}
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}

      <section className="card" aria-labelledby="cal-month">
        <MonthGrid month={month} now={now} items={items} path="/calendar" />
      </section>

      <section className="card" aria-labelledby="cal-list">
        <CardHead title={`รายการของ${monthLabel(month)}`} id="cal-list">
          <span className="count">
            {agenda.reduce((n, d) => n + days[d.key].length, 0)}
          </span>
        </CardHead>
        {agenda.length ? (
          <ol className="agenda">
            {agenda.map((d) => {
              const p = dateParts(`${d.key}T12:00:00+07:00`);
              return (
                <li
                  key={d.key}
                  id={`d-${d.key}`}
                  className={`agenda__day${d.key < today ? " is-past" : ""}`}
                >
                  <p className="agenda__date">
                    <span className="agenda__num">{p.day}</span>
                    <span>
                      {p.weekday} {p.month}
                      {d.key === today ? " (วันนี้)" : ""}
                    </span>
                  </p>
                  <ul className="agenda__items">
                    {days[d.key].map((it) => (
                      <li key={it.key} className="agenda__item">
                        <p className="agenda__title">
                          <span
                            className={`cal__key cal__chip--${it.kind}`}
                            aria-hidden="true"
                          />
                          {it.href ? (
                            <Link href={it.href}>{it.title}</Link>
                          ) : (
                            it.title
                          )}
                        </p>
                        <p className="agenda__meta">
                          <span>{CAL_KIND[it.kind]}</span>
                          <span>{timeText(it)}</span>
                          {it.place ? <span>{it.place}</span> : null}
                        </p>
                        {it.detail && it.kind !== "session" ? (
                          <p className="agenda__detail">{it.detail}</p>
                        ) : null}
                        <p className="agenda__acts">
                          <a
                            className="more-link"
                            href={googleCalendarUrl({
                              title: it.title,
                              start: new Date(it.start),
                              end: new Date(it.end ?? it.start),
                              allDay: it.allDay,
                              place: it.place,
                              detail: it.detail,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Icon name="calendar" className="icon--sm" />
                            เพิ่มลงปฏิทินของฉัน
                          </a>
                          {committee && it.event ? (
                            <button
                              type="button"
                              className="more-link"
                              onClick={() => setForm(fromEvent(it.event!))}
                            >
                              <Icon name="pencil" className="icon--sm" />
                              แก้ไข
                            </button>
                          ) : null}
                        </p>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="empty">
            <h3>เดือนนี้ยังไม่มีอะไรในปฏิทิน</h3>
            <p>
              {committee
                ? "กดเพิ่มในปฏิทิน เพื่อใส่กิจกรรม ประชุม หรือวันปิดแล็บ รอบสอนและกำหนดส่งของงานขึ้นเองอัตโนมัติ"
                : "กรรมการเพิ่มกิจกรรมได้ รอบสอนและกำหนดส่งของงานขึ้นเองอัตโนมัติ"}
            </p>
          </div>
        )}
      </section>

      {form ? (
        <EventForm
          key={form.id ?? "new"}
          initial={form}
          onClose={() => setForm(null)}
        />
      ) : null}
    </div>
  );
}

function EventForm({
  initial,
  onClose,
}: {
  initial: EventInput;
  onClose: () => void;
}) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState<EventInput>(initial);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const el = dlg.current;
    if (!el || el.open) return;
    el.showModal();
    el.querySelector<HTMLElement>("input, select, textarea")?.focus();
  }, []);

  const run = async (what: string, fn: () => Promise<{ error?: string }>) => {
    setSaving(true);
    setError("");
    const res = await fn().catch(() => ({
      error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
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
      aria-labelledby="ef-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("บันทึก", () => saveEvent(f));
        }}
      >
        <div className="dialog__head">
          <h2 id="ef-title">{f.id ? "แก้ไขในปฏิทิน" : "เพิ่มในปฏิทิน"}</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body form ef">
          <label className="form__row">
            <span className="form__label">ชื่อ</span>
            <input
              className="input"
              required
              minLength={2}
              maxLength={100}
              value={f.title}
              placeholder="เช่น ประชุมกรรมการ, ปิดแล็บช่วงสอบ"
              onChange={(e) => set("title", e.target.value)}
            />
          </label>
          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ชนิด</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.kind}
                  onChange={(e) => set("kind", e.target.value)}
                >
                  {(Object.keys(EVENT_KIND) as EventKind[]).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_KIND[k]}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
            </label>
            <label className="check ef__allday">
              <input
                type="checkbox"
                checked={f.allDay}
                onChange={(e) => set("allDay", e.target.checked)}
              />
              ทั้งวัน
            </label>
          </div>
          <div className="form__two">
            <label className="form__row">
              <span className="form__label">วันที่เริ่ม</span>
              <input
                className="input"
                type="date"
                required
                value={f.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </label>
            {f.allDay ? null : (
              <label className="form__row">
                <span className="form__label">เวลาเริ่ม</span>
                <input
                  className="input"
                  type="time"
                  required
                  value={f.time}
                  onChange={(e) => set("time", e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="form__two">
            <label className="form__row">
              <span className="form__label">วันที่จบ</span>
              <input
                className="input"
                type="date"
                min={f.date}
                value={f.endDate}
                onChange={(e) => set("endDate", e.target.value)}
              />
              <span className="field__help">เว้นว่างได้ถ้าจบวันเดียวกัน</span>
            </label>
            {f.allDay ? null : (
              <label className="form__row">
                <span className="form__label">เวลาจบ</span>
                <input
                  className="input"
                  type="time"
                  value={f.endTime}
                  onChange={(e) => set("endTime", e.target.value)}
                />
                <span className="field__help">เว้นว่างได้</span>
              </label>
            )}
          </div>
          <label className="form__row">
            <span className="form__label">สถานที่</span>
            <input
              className="input"
              maxLength={120}
              value={f.place}
              onChange={(e) => set("place", e.target.value)}
            />
          </label>
          <label className="form__row">
            <span className="form__label">รายละเอียด</span>
            <textarea
              className="textarea"
              rows={3}
              maxLength={1500}
              value={f.detail}
              onChange={(e) => set("detail", e.target.value)}
            />
          </label>

          {f.id ? (
            <div className="danger">
              {asking ? (
                <>
                  <p>
                    <strong>ลบรายการนี้ออกจากปฏิทิน?</strong> กู้คืนไม่ได้
                  </p>
                  <div className="danger__act">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setAsking(false)}
                      disabled={saving}
                    >
                      ไม่ลบ
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger"
                      disabled={saving}
                      onClick={() => run("ลบ", () => deleteEvent(f.id!))}
                    >
                      ลบออกจากปฏิทิน
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--danger-quiet"
                  onClick={() => setAsking(true)}
                >
                  ลบออกจากปฏิทิน
                </button>
              )}
            </div>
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
            บันทึก
          </button>
        </div>
      </form>
    </dialog>
  );
}
