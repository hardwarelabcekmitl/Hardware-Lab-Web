"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  cancelSession,
  joinSession,
  leaveSession,
  markAttendance,
} from "@/app/(app)/sessions/actions";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { Avatar } from "@/components/ui";
import {
  calendarUrl,
  dateParts,
  hasStarted,
  isUpcoming,
  timeRange,
  topicLabel,
  type SessionItem,
} from "@/lib/session-format";

// การ์ดรอบสอนหนึ่งรอบ: วันเวลา สถานที่ คนสอน ที่นั่ง คนที่ลงชื่อ และปุ่มที่เกี่ยวกับคนดู
// คนทั่วไป: ลงชื่อ ถอนชื่อ เพิ่มลงปฏิทิน
// คนสอนหรือกรรมการ: ยกเลิกรอบ และหลังรอบเริ่มเช็กชื่อ (คนที่มาได้ระดับ "กำลังเรียน" ในทักษะของรอบให้เอง)
export function SessionCard({
  s,
  committee,
  compact,
  now,
  onEdit,
}: {
  s: SessionItem;
  committee: boolean;
  compact?: boolean;
  onEdit?: (s: SessionItem) => void; // มีเมื่อหน้านั้นมีฟอร์มแก้รอบ
  now: number; // เวลาตอนเซิร์ฟเวอร์สร้างหน้า ให้สถานะของรอบตรงกันทั้งเซิร์ฟเวอร์และเบราว์เซอร์
}) {
  const router = useRouter();
  const { members, meId } = useRoster();
  const { skills } = useCatalog();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [showPeople, setShowPeople] = useState(false);

  const byId = (slug: string) => members.find((m) => m.id === slug);
  const host = byId(s.host);
  const hostNick = host?.nick ?? "สมาชิก";
  const mineJoined = s.people.some((p) => p.slug === meId);
  const isHost = s.host === meId;
  const manage = isHost || committee;
  const cancelled = s.status === "cancelled";
  const started = hasStarted(s, now);
  const upcoming = isUpcoming(s, now);
  const full = s.people.length >= s.seats;
  const d = dateParts(s.startsAt);
  const topic = topicLabel(skills, s.topic);
  const skillId = s.topic?.startsWith("skill:") ? s.topic.slice(6) : null;

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const res = await fn();
      if (res.error) setError(res.error);
      else router.refresh();
    });

  let status: string | null = null;
  if (cancelled) status = "ยกเลิกแล้ว";
  else if (!upcoming) status = "จบแล้ว";
  else if (started) status = "กำลังสอน";
  else if (mineJoined) status = "ลงชื่อแล้ว";
  else if (full) status = "เต็มแล้ว";

  return (
    <li
      className={`sess${cancelled ? " is-cancelled" : ""}${compact ? " sess--compact" : ""}`}
    >
      <div className="sess__date" aria-hidden="true">
        <span className="sess__wd">{d.weekday}</span>
        <span className="sess__day">{d.day}</span>
        <span className="sess__mo">{d.month}</span>
      </div>

      <div className="sess__main">
        <p className="sess__title">
          {s.title}
          {status ? (
            <span
              className={`chip sess__status${mineJoined && !cancelled ? " chip--teach" : ""}`}
            >
              {status}
            </span>
          ) : null}
        </p>
        <p className="sess__meta">
          <span className="visually-hidden">{d.full} </span>
          <span>
            <Icon name="clock" className="icon--sm" />
            {timeRange(s)}
          </span>
          {s.place ? (
            <span>
              <Icon name="pin" className="icon--sm" />
              {s.place}
            </span>
          ) : null}
          {topic ? (
            skillId ? (
              <Link
                className="sess__topic"
                href={`/members?skill=${skillId}&rel=teach`}
              >
                {topic}
              </Link>
            ) : (
              <span className="sess__topic">{topic}</span>
            )
          ) : null}
        </p>
        <p className="sess__host">
          {host ? <Avatar member={host} /> : null}
          <span>
            สอนโดย{" "}
            {host ? (
              <Link href={`/members/${host.id}`} className="sess__host-name">
                {host.nick}
              </Link>
            ) : (
              hostNick
            )}
          </span>
        </p>
        {!compact && s.detail ? (
          <p className="sess__detail">{s.detail}</p>
        ) : null}

        <div className="sess__seats">
          <span className="sess__bar" aria-hidden="true">
            <span
              style={{
                inlineSize: `${Math.min(100, (s.people.length / s.seats) * 100)}%`,
              }}
            />
          </span>
          <button
            type="button"
            className="more-link"
            onClick={() => setShowPeople((v) => !v)}
            aria-expanded={showPeople}
            disabled={!s.people.length}
          >
            <Icon name="users" className="icon--sm" />
            ลงชื่อ {s.people.length}/{s.seats}
          </button>
        </div>
        {showPeople && s.people.length ? (
          <ul className="sess__people">
            {s.people.map((p) => {
              const m = byId(p.slug);
              return (
                <li key={p.slug}>
                  <Link href={`/members/${p.slug}`} className="sess__person">
                    {m ? <Avatar member={m} /> : null}
                    <span>{m?.nick ?? p.slug}</span>
                    {p.attended ? (
                      <Icon name="check" className="icon--sm sess__came" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        {manage && started && !cancelled && s.people.length && !compact ? (
          <fieldset className="sess__check">
            <legend>
              เช็กชื่อ ผู้ที่มาเรียนได้ระดับ &quot;กำลังเรียน&quot;
              {topic && skillId ? ` ในเรื่อง${topic}` : ""} อัตโนมัติ
            </legend>
            {s.people.map((p) => (
              <label key={p.slug} className="check">
                <input
                  type="checkbox"
                  checked={p.attended}
                  disabled={pending}
                  onChange={(e) =>
                    run(() => markAttendance(s.id, p.slug, e.target.checked))
                  }
                />
                {byId(p.slug)?.nick ?? p.slug}
              </label>
            ))}
          </fieldset>
        ) : null}

        {error ? (
          <p className="form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {!cancelled && upcoming ? (
        <div className="sess__acts">
          {!isHost && !started ? (
            mineJoined ? (
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() => run(() => leaveSession(s.id))}
              >
                ถอนชื่อ
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--soft"
                disabled={pending || full}
                onClick={() => run(() => joinSession(s.id))}
                data-state={pending ? "loading" : undefined}
              >
                <Icon name="check" />
                {full ? "เต็มแล้ว" : "ลงชื่อ"}
              </button>
            )
          ) : null}
          {mineJoined || isHost ? (
            <a
              className="more-link"
              href={calendarUrl(s, hostNick)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="calendar" className="icon--sm" />
              เพิ่มลงปฏิทิน
            </a>
          ) : null}
          {manage && !started && !compact && onEdit ? (
            <button
              type="button"
              className="more-link"
              onClick={() => onEdit(s)}
            >
              <Icon name="pencil" className="icon--sm" />
              แก้ไข
            </button>
          ) : null}
          {manage && !started && !compact ? (
            confirmCancel ? (
              <span className="sess__confirm">
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={pending}
                  onClick={() => run(() => cancelSession(s.id))}
                >
                  ยืนยันยกเลิกรอบ
                </button>
                <button
                  type="button"
                  className="more-link"
                  onClick={() => setConfirmCancel(false)}
                >
                  ไม่ยกเลิก
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="more-link sess__cancel"
                onClick={() => setConfirmCancel(true)}
              >
                ยกเลิกรอบ
              </button>
            )
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
