"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { ProjectForm } from "@/components/project-form";
import { useRoster } from "@/components/roster";
import { Avatar, CardHead } from "@/components/ui";
import {
  BOARD,
  PROJECT_KIND,
  PROJECT_STATUS,
  type Project,
} from "@/lib/project-format";
import { dateParts, dayKey } from "@/lib/thai-date";

// กระดานสามคอลัมน์ตามสถานะ: เสนอไว้ กำลังทำ เสร็จแล้ว บนจอแคบเรียงลงมาเป็นสามช่วง
// เปลี่ยนสถานะที่หน้าของงาน ไม่มีการลากการ์ด เพราะใช้บนมือถือและคีย์บอร์ดได้ยาก
const HINT: Record<string, string> = {
  idea: "ยังไม่มีงานที่เสนอไว้ สมาชิกที่มีไอเดีย งานแข่งที่สนใจ หรือได้รับการติดต่อให้ทำงาน เสนอได้ที่ปุ่มเสนองาน",
  doing: "ยังไม่มีงานที่กำลังทำ",
  done: "ยังไม่มีงานที่เสร็จ",
};

export function ProjectsClient({
  items,
  canPropose,
  now,
  dbError,
}: {
  items: Project[];
  canPropose: boolean;
  now: number;
  dbError?: string;
}) {
  const { members, meId } = useRoster();
  const [adding, setAdding] = useState(false);
  const today = dayKey(now);
  const dropped = items.filter((p) => p.status === "dropped");

  const card = (p: Project) => {
    const lead = members.find((m) => m.id === p.lead);
    const mine =
      meId !== null &&
      (p.lead === meId || p.people.some((x) => x.slug === meId));
    const late = p.due !== null && p.due < today && p.status !== "done";
    return (
      <li key={p.id}>
        <Link className="pcard" href={`/projects/${p.id}`}>
          <span className="pcard__kind">
            {PROJECT_KIND[p.kind]}
            {mine ? <span className="pcard__mine">ฉันอยู่ในทีม</span> : null}
          </span>
          <span className="pcard__title">{p.title}</span>
          {p.summary ? <span className="pcard__sum">{p.summary}</span> : null}
          <span className="pcard__foot">
            <span className="pcard__lead">
              {lead ? <Avatar member={lead} /> : null}
              {lead?.nick ?? "ไม่มีหัวหน้างาน"}
              {p.people.length ? ` และอีก ${p.people.length} คน` : ""}
            </span>
            {p.due ? (
              <span className={late ? "pcard__due is-late" : "pcard__due"}>
                <Icon name="clock" className="icon--sm" />
                {late ? "เลยกำหนด " : "ส่ง "}
                {dateParts(`${p.due}T12:00:00+07:00`).short}
              </span>
            ) : null}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>งานของแล็บ</h1>
            <p className="lede">
              งานที่รับทำ งานแข่ง กิจกรรม และงานภายใน สมาชิกทุกคนเสนองานและเข้าร่วมทีมได้
            </p>
          </div>
        </div>
        <button
          className="btn btn--primary"
          type="button"
          disabled={!canPropose || Boolean(dbError)}
          onClick={() => setAdding(true)}
        >
          <Icon name="plus" />
          เสนองาน
        </button>
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}

      {items.length === 0 && !dbError ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีงาน</h3>
            <p>
              งานที่เสนอจะเรียงเป็นกระดานสามช่อง: เสนอไว้ กำลังทำ และเสร็จแล้ว
              สมาชิกที่มีไอเดีย งานแข่งที่สนใจ หรือได้รับการติดต่อให้ทำงาน เสนอได้ที่ปุ่มเสนองาน
            </p>
          </div>
        </section>
      ) : (
        <div className="board3">
          {BOARD.map((status) => {
            const list = items.filter((p) => p.status === status);
            return (
              <section
                key={status}
                className="card"
                aria-labelledby={`col-${status}`}
              >
                <CardHead title={PROJECT_STATUS[status]} id={`col-${status}`}>
                  <span className="count">{list.length}</span>
                </CardHead>
                {list.length ? (
                  <ul className="pcards">{list.map(card)}</ul>
                ) : (
                  <p className="dash">{HINT[status]}</p>
                )}
              </section>
            );
          })}
        </div>
      )}

      {dropped.length ? (
        <section className="card" aria-labelledby="col-dropped">
          <CardHead title={PROJECT_STATUS.dropped} id="col-dropped">
            <span className="count">{dropped.length}</span>
          </CardHead>
          <ul className="pcards pcards--row">{dropped.map(card)}</ul>
        </section>
      ) : null}

      {adding ? <ProjectForm onClose={() => setAdding(false)} /> : null}
    </div>
  );
}
