"use client";

import Link from "next/link";
import { useState } from "react";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import {
  Avatar,
  CardHead,
  GapLegend,
  GapList,
  Ring,
  SkillChips,
} from "@/components/ui";
import { useRoster } from "@/components/roster";
import { TRACK_GROUPS, TRACK_UNSURE, YEARS, type Member } from "@/lib/data";
import {
  basicsOf,
  specialsOf,
  basicsDone,
  byNick,
  gapRows,
  level,
  teaches,
  trackName,
  wants,
} from "@/lib/derive";

type Rel = "teach" | "can" | "want";
export type Filters = {
  q: string;
  year: string;
  track: string;
  skill: string;
  rel: Rel;
};

const RELS: { value: Rel; label: string }[] = [
  { value: "teach", label: "สอนได้" },
  { value: "can", label: "ทำได้เอง" },
  { value: "want", label: "อยากเรียน" },
];
const EMPTY: Filters = { q: "", year: "", track: "", skill: "", rel: "teach" };
// ค่า "unsure" ในตัวกรองสาย หมายถึงสมาชิกที่ยังไม่ได้เลือกสาย
const UNSURE = "unsure";
const FIRST = 24;

const matchesRel = (m: Member, skill: string, rel: Rel) =>
  rel === "teach"
    ? level(m, skill) === 3
    : rel === "can"
      ? level(m, skill) >= 2
      : m.want.includes(skill);

export function MembersClient({ initial }: { initial: Filters }) {
  const { members, meId } = useRoster();
  const { skills } = useCatalog();
  const BASICS = basicsOf(skills);
  const SPECIALS = specialsOf(skills);
  const [f, setF] = useState<Filters>(initial);
  const [all, setAll] = useState(false);
  const set = (patch: Partial<Filters>) =>
    setF((prev) => ({ ...prev, ...patch }));
  const q = f.q.trim().toLowerCase();
  const filtered = Boolean(q || f.year || f.track || f.skill);

  const list = members
    .filter((m) => {
      if (f.year && m.year !== f.year) return false;
      if (
        f.track &&
        (f.track === UNSURE ? m.track !== null : m.track !== f.track)
      )
        return false;
      if (f.skill && !matchesRel(m, f.skill, f.rel)) return false;
      if (q) {
        const hay = [
          m.nick,
          m.fullName ?? "",
          m.track ? trackName(m.track) : "",
          ...skills
            .filter((s) => level(m, s.id) >= 2 || m.want.includes(s.id))
            .map((s) => s.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(byNick);
  // ตัวกรองค้นจากทุกคนเสมอ แค่แสดงชุดแรกก่อน หน้าจะได้ไม่ยาวเกินบนมือถือ
  const shown = all ? list : list.slice(0, FIRST);

  return (
    <>
      <section className="card" aria-labelledby="list-title">
        <div className="card__head">
          <h1 id="list-title">สมาชิก</h1>
          <span className="count">{list.length}</span>
          {meId ? (
            <Link className="btn btn--primary" href={`/members/${meId}?edit=1`}>
              <Icon name="pencil" />
              ทักษะของฉัน
            </Link>
          ) : null}
        </div>

        <form
          className="filterbar"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="searchbox">
            <Icon name="search" />
            <span className="visually-hidden">ค้นหาสมาชิก</span>
            <input
              type="search"
              placeholder="ค้นหาชื่อ สาย ทักษะ"
              autoComplete="off"
              value={f.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </label>
          <span className="pick">
            <select
              className="select"
              aria-label="ชั้นปี"
              value={f.year}
              onChange={(e) => set({ year: e.target.value })}
            >
              <option value="">ทุกชั้นปี</option>
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <Icon name="chevron" className="icon--sm" />
          </span>
          <span className="pick">
            <select
              className="select"
              aria-label="สาย"
              value={f.track}
              onChange={(e) => set({ track: e.target.value })}
            >
              <option value="">ทุกสาย</option>
              {TRACK_GROUPS.map((g) => (
                <optgroup key={g.name} label={g.name}>
                  {g.tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={UNSURE}>{TRACK_UNSURE}</option>
            </select>
            <Icon name="chevron" className="icon--sm" />
          </span>
          <span className="pick">
            <select
              className="select"
              aria-label="ทักษะ"
              value={f.skill}
              onChange={(e) => set({ skill: e.target.value })}
            >
              <option value="">ทุกทักษะ</option>
              <optgroup label="พื้นฐาน">
                {BASICS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="เฉพาะทาง">
                {SPECIALS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <Icon name="chevron" className="icon--sm" />
          </span>
          {/* ตัวเลือกระดับโผล่มาเมื่อเลือกทักษะแล้วเท่านั้น */}
          {f.skill && (
            <span className="seg" role="group" aria-label="ระดับ">
              {RELS.map((r) => (
                <label key={r.value} className="seg__opt">
                  <input
                    type="radio"
                    name="rel"
                    value={r.value}
                    checked={f.rel === r.value}
                    onChange={() => set({ rel: r.value })}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </span>
          )}
          {filtered && (
            <button
              className="ibtn"
              type="button"
              aria-label="ล้างตัวกรอง"
              title="ล้างตัวกรอง"
              onClick={() => setF(EMPTY)}
            >
              <Icon name="x" />
            </button>
          )}
        </form>

        {list.length > 0 ? (
          <p className="hint mtable__key">
            ในช่องสอนได้ ชิปที่มีเครื่องหมายถูกคือระดับที่กรรมการรับรองแล้ว
            ชิปเส้นขอบคือระดับที่สมาชิกระบุเอง
          </p>
        ) : null}
        {list.length > 0 ? (
          <table className="mtable">
            <thead>
              <tr>
                <th scope="col">ชื่อ</th>
                <th scope="col">
                  <span>
                    <Icon name="cap" className="icon--sm ico-teach" />
                    สอนได้
                  </span>
                </th>
                <th scope="col">
                  <span>
                    <Icon name="heart" className="icon--sm ico-want" />
                    อยากเรียน
                  </span>
                </th>
                <th scope="col">พื้นฐาน</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id}>
                  <td className="cell-who">
                    <Link className="who" href={`/members/${m.id}`}>
                      <Avatar member={m} />
                      <span>
                        <span className="who__name">
                          {m.nick}
                          {m.fullName ? (
                            <span className="who__real">{m.fullName}</span>
                          ) : null}
                        </span>
                        <span className="who__meta">
                          <span>{m.year}</span>
                          {m.track ? <span>{trackName(m.track)}</span> : null}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td
                    className={
                      teaches(skills, m).length
                        ? "cell-list"
                        : "cell-list is-empty"
                    }
                  >
                    <span className="cell-ico ico-teach">
                      <Icon name="cap" className="icon--sm" />
                      <span className="visually-hidden">สอนได้</span>
                    </span>
                    <SkillChips
                      list={teaches(skills, m)}
                      kind="teach"
                      first={f.skill}
                      member={m}
                    />
                  </td>
                  <td
                    className={
                      wants(skills, m).length
                        ? "cell-list"
                        : "cell-list is-empty"
                    }
                  >
                    <span className="cell-ico ico-want">
                      <Icon name="heart" className="icon--sm" />
                      <span className="visually-hidden">อยากเรียน</span>
                    </span>
                    <SkillChips
                      list={wants(skills, m)}
                      kind="want"
                      first={f.skill}
                      member={m}
                    />
                  </td>
                  <td className="cell-basics">
                    <Ring n={basicsDone(skills, m)} total={BASICS.length} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">
            <h3>ไม่พบสมาชิกที่ตรงกับตัวกรอง</h3>
            <p>ลองนำตัวกรองบางตัวออก</p>
            <button className="btn" type="button" onClick={() => setF(EMPTY)}>
              ล้างตัวกรอง
            </button>
          </div>
        )}

        {shown.length < list.length ? (
          <button
            className="btn btn--block"
            type="button"
            onClick={() => setAll(true)}
          >
            แสดงอีก {list.length - shown.length} คน
          </button>
        ) : null}
        <p className="list__foot" aria-live="polite">
          {filtered
            ? `ตรงกับตัวกรอง ${list.length} จาก ${members.length} คน`
            : `ทั้งหมด ${members.length} คน`}
        </p>
      </section>

      <aside className="card side" aria-labelledby="gap-title">
        <CardHead title="เรื่องที่สมาชิกอยากเรียน" id="gap-title">
          <GapLegend />
        </CardHead>
        <GapList
          rows={gapRows(skills, members)}
          onPick={(skill) => set({ skill, rel: "want" })}
        />
      </aside>
    </>
  );
}
