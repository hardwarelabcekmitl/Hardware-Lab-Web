"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { NotesThread, type Viewer } from "@/components/notes-thread";
import { ProjectForm } from "@/components/project-form";
import { useRoster } from "@/components/roster";
import { Avatar, CardHead } from "@/components/ui";
import type { Note } from "@/lib/notes";
import {
  PROJECT_KIND,
  PROJECT_LIMITS,
  PROJECT_STATUS,
  type Project,
  type ProjectStatus,
} from "@/lib/project-format";
import { dateParts, dayKey } from "@/lib/thai-date";
import {
  removeProjectMember,
  setProjectMember,
  setProjectStatus,
} from "../actions";

// หน้าของงานหนึ่งงาน
// ทุกคน: อ่าน เข้าร่วมหรือออกจากทีม คุยในห้องของงาน
// หัวหน้างานและกรรมการ: แก้รายละเอียด เปลี่ยนสถานะ เพิ่มหรือนำคนออกจากทีม และตั้งหน้าที่ของแต่ละคน
export function ProjectView({
  project: p,
  notes,
  viewer,
  now,
  lessons,
}: {
  project: Project;
  notes: Note[];
  viewer: Viewer;
  now: number;
  lessons: { id: number; title: string }[]; // คู่มือที่ผูกกับงานนี้ (บทเรียนจากงาน)
}) {
  const router = useRouter();
  const { members, meId } = useRoster();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const byId = (slug: string) => members.find((m) => m.id === slug);
  const lead = byId(p.lead);
  const manage = viewer.committee || (meId !== null && p.lead === meId);
  const inTeam =
    meId !== null && (p.lead === meId || p.people.some((x) => x.slug === meId));
  const late = p.due !== null && p.due < dayKey(now) && p.status !== "done";
  const outside = members.filter(
    (m) => m.id !== p.lead && !p.people.some((x) => x.slug === m.id),
  );

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const res = await fn();
      if (res.error) setError(res.error);
      else router.refresh();
    });

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <p className="hint">
              <Link href="/projects">งานของแล็บ</Link>
            </p>
            <h1>{p.title}</h1>
            <div className="chips">
              <span className="chip">{PROJECT_KIND[p.kind]}</span>
              {manage ? null : (
                <span className="chip">{PROJECT_STATUS[p.status]}</span>
              )}
              {p.due ? (
                <span className={late ? "chip chip--want" : "chip"}>
                  {late ? "เลยกำหนด " : "กำหนดส่ง "}
                  {dateParts(`${p.due}T12:00:00+07:00`).full}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        {manage ? (
          <label className="pick pv__status">
            <span className="visually-hidden">สถานะของงาน</span>
            <select
              className="select"
              value={p.status}
              disabled={pending}
              onChange={(e) =>
                run(() => setProjectStatus(p.id, e.target.value))
              }
            >
              {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((k) => (
                <option key={k} value={k}>
                  {PROJECT_STATUS[k]}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
        ) : null}
        {manage ? (
          <button
            type="button"
            className="btn"
            onClick={() => setEditing(true)}
          >
            <Icon name="pencil" />
            แก้ไขงาน
          </button>
        ) : null}
      </section>

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="duo">
        <section className="card" aria-labelledby="pv-about">
          <CardHead title="เกี่ยวกับงานนี้" id="pv-about" />
          {p.summary ? <p className="pv__sum">{p.summary}</p> : null}
          {p.detail ? <p className="pv__detail">{p.detail}</p> : null}
          {!p.summary && !p.detail ? (
            <p className="dash">
              ยังไม่มีรายละเอียด{manage ? " เพิ่มได้ที่ปุ่มแก้ไขงาน" : ""}
            </p>
          ) : null}
          {p.partner ? (
            <p className="pv__partner">
              <span className="pv__label">ทำให้หรือจัดโดย</span> {p.partner}
            </p>
          ) : null}
          {p.links.length ? (
            <ul className="msg__links pv__links">
              {p.links.map((l) => (
                <li key={l.url}>
                  <a
                    className="linkcard"
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    <Icon name="link" className="icon--sm" />
                    <span className="linkcard__text">
                      <span className="linkcard__host">{l.label}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="pv__lessons">
            <span className="pv__label">บทเรียนจากงานนี้</span>
            {lessons.map((g) => (
              <Link key={g.id} className="more-link" href={`/guides/${g.id}`}>
                <Icon name="book" className="icon--sm" />
                {g.title}
              </Link>
            ))}
            <Link
              className="more-link"
              href={`/guides/new?kind=lesson&about=project:${p.id}`}
            >
              <Icon name="pencil" className="icon--sm" />
              {lessons.length ? "เขียนเพิ่ม" : "เขียนบทเรียนจากงานนี้"}
            </Link>
          </div>
        </section>

        <section className="card" aria-labelledby="pv-team">
          <CardHead title="ทีม" id="pv-team">
            <span className="count">{p.people.length + 1}</span>
          </CardHead>
          <ul className="team">
            <li className="team__row">
              <Link className="team__who" href={`/members/${p.lead}`}>
                {lead ? <Avatar member={lead} /> : null}
                <span>{lead?.nick ?? p.lead}</span>
              </Link>
              <span className="team__role">หัวหน้างาน</span>
            </li>
            {p.people.map((x) => {
              const m = byId(x.slug);
              return (
                <li key={x.slug} className="team__row">
                  <Link className="team__who" href={`/members/${x.slug}`}>
                    {m ? <Avatar member={m} /> : null}
                    <span>{m?.nick ?? x.slug}</span>
                  </Link>
                  {manage || x.slug === meId ? (
                    <input
                      className="input team__role-input"
                      defaultValue={x.role}
                      maxLength={PROJECT_LIMITS.role}
                      placeholder="หน้าที่ในทีม"
                      aria-label={`หน้าที่ของ ${m?.nick ?? x.slug}`}
                      onBlur={(e) => {
                        if (e.target.value.trim() !== x.role)
                          run(() =>
                            setProjectMember(p.id, {
                              slug: x.slug,
                              role: e.target.value,
                            }),
                          );
                      }}
                    />
                  ) : (
                    <span className="team__role">{x.role}</span>
                  )}
                  {manage && x.slug !== meId ? (
                    <button
                      type="button"
                      className="ibtn ibtn--plain"
                      disabled={pending}
                      aria-label={`นำ ${m?.nick ?? x.slug} ออกจากทีม`}
                      onClick={() =>
                        run(() => removeProjectMember(p.id, x.slug))
                      }
                    >
                      <Icon name="x" className="icon--sm" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <div className="team__acts">
            {meId && !inTeam ? (
              <button
                type="button"
                className="btn btn--soft"
                disabled={pending}
                onClick={() => run(() => setProjectMember(p.id, {}))}
              >
                <Icon name="plus" />
                เข้าร่วมทีม
              </button>
            ) : null}
            {meId && inTeam && p.lead !== meId ? (
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() => run(() => removeProjectMember(p.id))}
              >
                ออกจากทีม
              </button>
            ) : null}
            {manage ? (
              <form
                className="team__add"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!adding) return;
                  run(() => setProjectMember(p.id, { slug: adding }));
                  setAdding("");
                }}
              >
                <label className="pick">
                  <span className="visually-hidden">เพิ่มคนเข้าทีม</span>
                  <select
                    className="select"
                    value={adding}
                    onChange={(e) => setAdding(e.target.value)}
                  >
                    <option value="">เพิ่มคนเข้าทีม</option>
                    {outside.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nick} ({m.year})
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </label>
                <button
                  type="submit"
                  className="btn"
                  disabled={!adding || pending}
                >
                  เพิ่ม
                </button>
              </form>
            ) : null}
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="pv-chat">
        <CardHead title="ห้องคุยของงาน" id="pv-chat" />
        <NotesThread
          target={`project:${p.id}`}
          notes={notes}
          viewer={viewer}
          channel={p.title}
          intro="แจ้งความคืบหน้า แบ่งงาน และวางลิงก์ของงานได้ที่นี่ สมาชิกทุกคนเห็น"
        />
      </section>

      {editing ? (
        <ProjectForm project={p} onClose={() => setEditing(false)} />
      ) : null}
    </div>
  );
}
