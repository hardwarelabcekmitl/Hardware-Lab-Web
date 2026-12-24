"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { SkillMapView } from "@/components/skill-map";
import { CardHead } from "@/components/ui";
import { LIMITS, cleanMap, makeId, type Catalog } from "@/lib/catalog";
import type { Skill, YearGuide } from "@/lib/data";
import { basicsOf, specialsOf } from "@/lib/derive";
import { ROOT_ID, type MapNode } from "@/lib/roadmaps";
import { resetConfig, saveConfig } from "./actions";

// หน้าแก้รายการที่ทั้งเว็บใช้: ทักษะ แนวทางรายปี และแผนที่ของแต่ละสาย
// แต่ละส่วนแก้ในหน้าจอก่อน ยังไม่มีผลจนกดบันทึก กดบันทึกแล้วทั้งเว็บเปลี่ยนทันที
// รหัส (id) ของทักษะและหัวข้อไม่เปลี่ยนเมื่อแก้ชื่อ ระดับที่สมาชิกบันทึก ห้องคุย และผลงานที่ส่งตรวจจึงยังผูกกับของเดิม
// ลบทักษะหรือหัวข้อ: ข้อมูลที่ผูกอยู่ไม่ถูกลบจากฐานข้อมูล แต่จะไม่แสดงอีก หน้าจอจึงบอกก่อนบันทึกว่ากำลังจะลบอะไร
type Track = { id: string; name: string; group: string };
const TABS = [
  { id: "skills", label: "ทักษะ" },
  { id: "years", label: "รายปี" },
  { id: "maps", label: "แผนที่ของสาย" },
] as const;

export function CatalogClient({
  catalog,
  committee,
  tab,
  track,
  tracks,
}: {
  catalog: Catalog;
  committee: boolean;
  tab: "skills" | "years" | "maps";
  track: string;
  tracks: Track[];
}) {
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ทักษะ รายปี และแผนที่</h1>
            <p className="lede">
              {committee
                ? "รายการที่ทั้งเว็บใช้ แก้แล้วกดบันทึก ทุกหน้าเปลี่ยนตามทันที"
                : "แก้แผนที่ทักษะของสายที่คุณเป็นหัวหน้าสาย"}
            </p>
          </div>
        </div>
      </section>

      {committee ? (
        <nav className="subnav" aria-label="ส่วนที่แก้ได้">
          {TABS.map((t) => (
            <Link
              key={t.id}
              className={t.id === tab ? "subnav__link is-on" : "subnav__link"}
              href={`/manage/catalog?tab=${t.id}`}
              aria-current={t.id === tab ? "page" : undefined}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      ) : null}

      {tab === "skills" ? (
        <SkillsEditor
          initial={catalog.skills}
          edited={catalog.edited.includes("skills")}
        />
      ) : null}
      {tab === "years" ? (
        <YearsEditor
          initial={catalog.years}
          skills={catalog.skills}
          edited={catalog.edited.includes("years")}
        />
      ) : null}
      {tab === "maps" ? (
        <MapEditor
          key={track}
          track={track}
          tracks={tracks}
          catalog={catalog}
        />
      ) : null}
    </div>
  );
}

// แถบท้ายของแต่ละส่วน: ข้อความเตือนสิ่งที่จะหายไป ผลการบันทึก ปุ่มกลับไปใช้ค่าตั้งต้น และปุ่มบันทึก
function SaveBar({
  configKey,
  value,
  dirty,
  edited,
  warn,
  blocked,
  onSaved,
}: {
  configKey: string;
  value: unknown;
  dirty: boolean;
  edited: boolean;
  warn?: string;
  blocked?: string;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{
    kind: "error" | "ok";
    text: string;
  } | null>(null);
  const [asking, setAsking] = useState(false);

  const run = (
    what: string,
    fn: () => Promise<{ error?: string }>,
    ok: string,
    after?: () => void,
  ) =>
    start(async () => {
      setStatus(null);
      const res = await fn().catch(() => ({
        error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
      }));
      if (res.error) return setStatus({ kind: "error", text: res.error });
      setStatus({ kind: "ok", text: ok });
      setAsking(false);
      after?.();
      router.refresh();
    });

  return (
    <div className="ce-save">
      {warn ? <p className="ce-save__warn">{warn}</p> : null}
      {blocked ? (
        <p className="form__error" role="alert">
          {blocked}
        </p>
      ) : null}
      {status ? (
        <p
          className={status.kind === "error" ? "form__error" : "form__ok"}
          role={status.kind === "error" ? "alert" : "status"}
        >
          {status.text}
        </p>
      ) : null}
      <div className="ce-save__acts">
        {edited ? (
          asking ? (
            <span className="ce-save__confirm">
              <button
                type="button"
                className="btn btn--danger"
                disabled={pending}
                onClick={() =>
                  run(
                    "ล้างค่าที่แก้ไว้",
                    () => resetConfig(configKey),
                    "กลับไปใช้ค่าตั้งต้นแล้ว",
                    () => window.location.reload(),
                  )
                }
              >
                ยืนยัน ล้างที่แก้ไว้ทั้งหมด
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setAsking(false)}
              >
                ยกเลิก
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="btn btn--danger-quiet"
              onClick={() => setAsking(true)}
            >
              กลับไปใช้ค่าตั้งต้น
            </button>
          )
        ) : (
          <span className="hint">ยังใช้ค่าตั้งต้น ไม่เคยแก้จากหน้าเว็บ</span>
        )}
        <span className="ce-save__main">
          {dirty ? <span className="hint">มีการแก้ที่ยังไม่ได้บันทึก</span> : null}
          <button
            type="button"
            className="btn btn--primary"
            disabled={pending || !dirty || Boolean(blocked)}
            data-state={pending ? "loading" : undefined}
            onClick={() =>
              run(
                "บันทึก",
                () => saveConfig(configKey, value),
                "บันทึกแล้ว ทั้งเว็บใช้รายการใหม่",
                onSaved,
              )
            }
          >
            บันทึก
          </button>
        </span>
      </div>
    </div>
  );
}

const move = <T,>(list: T[], i: number, by: number) => {
  const j = i + by;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

function RowTools({
  label,
  onUp,
  onDown,
  onDelete,
  first,
  last,
}: {
  label: string;
  onUp: () => void;
  onDown: () => void;
  onDelete: () => void;
  first: boolean;
  last: boolean;
}) {
  return (
    <span className="ce-tools">
      <button
        type="button"
        className="ibtn ibtn--plain"
        disabled={first}
        onClick={onUp}
        aria-label={`เลื่อน ${label} ขึ้น`}
      >
        <Icon name="chevron" className="icon--up" />
      </button>
      <button
        type="button"
        className="ibtn ibtn--plain"
        disabled={last}
        onClick={onDown}
        aria-label={`เลื่อน ${label} ลง`}
      >
        <Icon name="chevron" />
      </button>
      <button
        type="button"
        className="ibtn ibtn--plain"
        onClick={onDelete}
        aria-label={`ลบ ${label}`}
      >
        <Icon name="x" />
      </button>
    </span>
  );
}

// ── ทักษะ ──────────────────────────────────────────────
type SkillDraft = Skill & { coursesText: string };
const toDraft = (s: Skill): SkillDraft => ({
  ...s,
  coursesText: (s.courses ?? []).join(", "),
});
const fromDraft = (d: SkillDraft): Skill => {
  const courses = d.coursesText.split(/[^0-9]+/).filter((c) => c.length === 8);
  return {
    id: d.id,
    name: d.name,
    group: d.group,
    ...(d.verify ? { verify: d.verify } : {}),
    ...(d.teach ? { teach: d.teach } : {}),
    ...(courses.length ? { courses } : {}),
  };
};

function SkillsEditor({
  initial,
  edited,
}: {
  initial: Skill[];
  edited: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [list, setList] = useState<SkillDraft[]>(() => initial.map(toDraft));
  // แถวย่อไว้ทั้งหมด เปิดแก้ทีละข้อ ค้นหาได้ รายการจึงสั้นพอจะกวาดตาดูทั้งชุด
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const value = list.map(fromDraft);
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  const removed = saved.filter((s) => !list.some((x) => x.id === s.id));
  const patch = (i: number, p: Partial<SkillDraft>) =>
    setList((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const add = (group: Skill["group"]) => {
    const id = makeId("skill", new Set(list.map((x) => x.id)));
    setList((l) => [...l, { id, name: "", group, coursesText: "" }]);
    setQ("");
    setOpen(id);
  };
  const shown = (d: SkillDraft) => {
    const text = q.trim().toLowerCase();
    return (
      !text ||
      d.id === open ||
      [d.name, d.verify ?? "", d.teach ?? ""].some((x) =>
        x.toLowerCase().includes(text),
      )
    );
  };
  // ข้อที่ต่างจากที่บันทึกไว้ (รวมข้อที่เพิ่มใหม่)
  const changed = (d: SkillDraft) =>
    JSON.stringify(fromDraft(d)) !==
    JSON.stringify(saved.find((x) => x.id === d.id));
  const unnamed = list.some((s) => !s.name.trim());
  // เลื่อนขึ้นลงภายในกลุ่มเดียวกัน (สองกลุ่มอยู่ในรายการเดียว จึงต้องหาตัวถัดไปที่อยู่กลุ่มเดียวกัน)
  const neighbour = (i: number, by: number) => {
    for (let j = i + by; j >= 0 && j < list.length; j += by)
      if (list[j].group === list[i].group) return j;
    return -1;
  };
  const swap = (i: number, j: number) =>
    setList((l) => {
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const block = (group: Skill["group"], title: string, help: string) => (
    <section className="card" aria-labelledby={`ce-${group}`}>
      <CardHead title={title} id={`ce-${group}`}>
        <span className="count">
          {list.filter((s) => s.group === group).length}
        </span>
      </CardHead>
      <p className="hint">{help}</p>
      <ul className="ce-list">
        {list.map((s, i) =>
          s.group === group ? (
            <li
              key={s.id}
              className={open === s.id ? "ce-row is-open" : "ce-row"}
              hidden={!shown(s)}
            >
              <div className="ce-row__head">
                <button
                  type="button"
                  className="ce-row__toggle"
                  aria-expanded={open === s.id}
                  onClick={() => setOpen(open === s.id ? null : s.id)}
                >
                  <span className="ce-row__title">
                    {s.name || "ยังไม่ได้ตั้งชื่อ"}
                    {changed(s) ? (
                      <span className="chip chip--teach">แก้แล้ว</span>
                    ) : null}
                  </span>
                  <span className="ce-row__meta">
                    {s.verify || "ยังไม่มีเกณฑ์ของระดับทำได้เอง"}
                  </span>
                </button>
                <span className="ce-row__state">
                  {open === s.id ? "กำลังแก้" : ""}
                </span>
                <RowTools
                  label={s.name || "ทักษะนี้"}
                  first={neighbour(i, -1) < 0}
                  last={neighbour(i, 1) < 0}
                  onUp={() => swap(i, neighbour(i, -1))}
                  onDown={() => swap(i, neighbour(i, 1))}
                  onDelete={() => setList((l) => l.filter((_, k) => k !== i))}
                />
              </div>
              {open === s.id ? (
                <div className="form ce-row__body">
                  <div className="form__two ce-row__two">
                    <label className="form__row">
                      <span className="form__label">ชื่อทักษะ</span>
                      <input
                        className="input"
                        value={s.name}
                        maxLength={LIMITS.name}
                        onChange={(e) => patch(i, { name: e.target.value })}
                      />
                    </label>
                    <label className="form__row">
                      <span className="form__label">กลุ่ม</span>
                      <span className="pick">
                        <select
                          className="select"
                          value={s.group}
                          onChange={(e) =>
                            patch(i, {
                              group:
                                e.target.value === "special"
                                  ? "special"
                                  : "basic",
                            })
                          }
                        >
                          <option value="basic">พื้นฐาน</option>
                          <option value="special">เฉพาะทาง</option>
                        </select>
                        <Icon name="chevron" />
                      </span>
                    </label>
                  </div>
                  <label className="form__row">
                    <span className="form__label">เกณฑ์ของระดับทำได้เอง</span>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={s.verify ?? ""}
                      maxLength={LIMITS.verify}
                      onChange={(e) => patch(i, { verify: e.target.value })}
                    />
                    <span className="field__help">
                      สิ่งที่สมาชิกต้องทำให้ดู จึงนับว่าทำเรื่องนี้ได้เอง
                    </span>
                  </label>
                  <label className="form__row">
                    <span className="form__label">
                      เกณฑ์ของระดับสอนได้ (ไม่บังคับ)
                    </span>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={s.teach ?? ""}
                      maxLength={LIMITS.verify}
                      onChange={(e) => patch(i, { teach: e.target.value })}
                    />
                    <span className="field__help">
                      เว้นว่างไว้จะใช้เกณฑ์กลางของแล็บ
                    </span>
                  </label>
                  <label className="form__row">
                    <span className="form__label">
                      รหัสวิชาที่สอนเรื่องนี้ (ไม่บังคับ)
                    </span>
                    <input
                      className="input"
                      value={s.coursesText}
                      inputMode="numeric"
                      onChange={(e) =>
                        patch(i, { coursesText: e.target.value })
                      }
                    />
                    <span className="field__help">
                      รหัส 8 หลัก คั่นด้วยจุลภาค ดูรหัสได้ที่หน้าวิชา ตอนนี้อ่านได้{" "}
                      {fromDraft(s).courses?.length ?? 0} วิชา
                    </span>
                  </label>
                </div>
              ) : null}
            </li>
          ) : null,
        )}
      </ul>
      <button
        type="button"
        className="btn"
        disabled={list.length >= LIMITS.skills}
        onClick={() => add(group)}
      >
        <Icon name="plus" />
        เพิ่มทักษะ{group === "basic" ? "พื้นฐาน" : "เฉพาะทาง"}
      </button>
    </section>
  );

  return (
    <>
      <label className="searchbox ce-search">
        <Icon name="search" />
        <span className="visually-hidden">ค้นหาทักษะ</span>
        <input
          type="search"
          placeholder="ค้นหาทักษะจากชื่อหรือเกณฑ์"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {block(
        "basic",
        "ทักษะพื้นฐาน",
        "เรื่องที่สมาชิกทุกคนควรทำได้เอง กดที่แถวเพื่อเปิดแก้ชื่อ เกณฑ์ และรหัสวิชา",
      )}
      {block(
        "special",
        "ทักษะเฉพาะทาง",
        "เรื่องที่ไม่ได้บังคับทุกคน ใช้ระบุว่าสมาชิกสอนเรื่องใดได้และอยากเรียนเรื่องใด",
      )}
      <section className="card ce-savecard">
        <SaveBar
          configKey="skills"
          value={value}
          dirty={dirty}
          edited={edited}
          blocked={unnamed ? "มีทักษะที่ยังไม่ได้ตั้งชื่อ ตั้งชื่อหรือลบออกก่อนบันทึก" : undefined}
          warn={
            removed.length
              ? `จะลบ ${removed.length} ทักษะ: ${removed.map((s) => s.name).join(", ")} ระดับที่สมาชิกบันทึกไว้ในข้อเหล่านี้จะไม่แสดงอีก`
              : undefined
          }
          onSaved={() => setSaved(value)}
        />
      </section>
    </>
  );
}

// ── แนวทางรายปี ────────────────────────────────────────
function YearsEditor({
  initial,
  skills,
  edited,
}: {
  initial: YearGuide[];
  skills: Skill[];
  edited: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [years, setYears] = useState(initial);
  const dirty = JSON.stringify(years) !== JSON.stringify(saved);
  const patch = (year: number, p: Partial<YearGuide>) =>
    setYears((l) => l.map((g) => (g.year === year ? { ...g, ...p } : g)));
  const groups = [
    { title: "พื้นฐาน", list: basicsOf(skills) },
    { title: "เฉพาะทาง", list: specialsOf(skills) },
  ];
  const used = (id: string) =>
    years.filter((g) => g.skills.includes(id)).map((g) => g.year);
  const unplaced = basicsOf(skills).filter((s) => !used(s.id).length);

  return (
    <>
      {years.map((g) => (
        <section
          key={g.year}
          className="card"
          aria-labelledby={`ce-y${g.year}`}
        >
          <CardHead title={`ปี ${g.year}`} id={`ce-y${g.year}`}>
            <span className="count">
              {g.skills.filter((id) => skills.some((s) => s.id === id)).length}
            </span>
          </CardHead>
          <div className="form">
            <label className="form__row">
              <span className="form__label">เป้าของปีนี้</span>
              <input
                className="input"
                value={g.focus}
                maxLength={LIMITS.focus}
                placeholder="ประโยคเดียวว่าจบปีนี้ควรทำอะไรได้"
                onChange={(e) => patch(g.year, { focus: e.target.value })}
              />
            </label>
            {groups.map((grp) => (
              <fieldset key={grp.title} className="ce-checks">
                <legend>ทักษะ{grp.title}ที่ควรทำได้ภายในปีนี้</legend>
                {grp.list.map((s) => {
                  const elsewhere = used(s.id).filter((y) => y !== g.year);
                  return (
                    <label key={s.id} className="check">
                      <input
                        type="checkbox"
                        checked={g.skills.includes(s.id)}
                        onChange={(e) =>
                          patch(g.year, {
                            skills: e.target.checked
                              ? [...g.skills, s.id]
                              : g.skills.filter((x) => x !== s.id),
                          })
                        }
                      />
                      {s.name}
                      {elsewhere.length ? (
                        <span className="ce-checks__note">
                          อยู่ปี {elsewhere.join(", ")} แล้ว
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </fieldset>
            ))}
            <label className="form__row">
              <span className="form__label">
                หัวข้อในสายของตัวเองที่ควรผ่านแล้ว (นับสะสม)
              </span>
              <input
                className="input ce-num"
                type="number"
                min={0}
                max={30}
                value={g.trackNodes}
                onChange={(e) =>
                  patch(g.year, {
                    trackNodes: Math.max(
                      0,
                      Math.min(30, Number(e.target.value) || 0),
                    ),
                  })
                }
              />
              <span className="field__help">ใส่ 0 ถ้าปีนี้ยังไม่ต้องเลือกสาย</span>
            </label>
          </div>
        </section>
      ))}
      <section className="card ce-savecard">
        <SaveBar
          configKey="years"
          value={years}
          dirty={dirty}
          edited={edited}
          warn={
            unplaced.length
              ? `พื้นฐาน ${unplaced.length} ข้อยังไม่อยู่ในปีไหน: ${unplaced.map((s) => s.name).join(", ")}`
              : undefined
          }
          onSaved={() => setSaved(years)}
        />
      </section>
    </>
  );
}

// ── แผนที่ของสาย ───────────────────────────────────────
function MapEditor({
  track,
  tracks,
  catalog,
}: {
  track: string;
  tracks: Track[];
  catalog: Catalog;
}) {
  const router = useRouter();
  const current = catalog.maps[track];
  const initialNodes = (current?.nodes ?? []).filter((n) => n.id !== ROOT_ID);
  const [saved, setSaved] = useState({
    source: current?.source ?? "",
    nodes: initialNodes,
  });
  const [source, setSource] = useState(saved.source);
  const [nodes, setNodes] = useState<MapNode[]>(initialNodes);
  const value = { source, nodes };
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  const removed = saved.nodes.filter((n) => !nodes.some((x) => x.id === n.id));
  const patch = (i: number, p: Partial<MapNode>) =>
    setNodes((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const name = (id: string) =>
    id === ROOT_ID
      ? "พื้นฐานของแล็บ"
      : (nodes.find((n) => n.id === id)?.name ?? id);
  const unnamed = nodes.some((n) => !n.name.trim());
  const checked = nodes.length && !unnamed ? cleanMap(value) : null;
  const problem = unnamed
    ? "มีหัวข้อที่ยังไม่ได้ตั้งชื่อ ตั้งชื่อหรือลบออกก่อนบันทึก"
    : !nodes.length
      ? "ต้องมีหัวข้ออย่างน้อยหนึ่งหัวข้อ"
      : checked && "error" in checked
        ? checked.error
        : undefined;
  const trackName = tracks.find((t) => t.id === track)?.name ?? track;

  const remove = (i: number) =>
    setNodes((l) => {
      const gone = l[i].id;
      return l
        .filter((_, k) => k !== i)
        .map((n) => ({ ...n, after: n.after.filter((a) => a !== gone) }));
    });
  const add = () =>
    setNodes((l) => [
      ...l,
      {
        id: makeId("node", new Set(l.map((x) => x.id))),
        name: "",
        after: [l.length ? l[l.length - 1].id : ROOT_ID],
      },
    ]);

  return (
    <>
      <section className="card" aria-labelledby="ce-map">
        <CardHead title={`แผนที่ของสาย ${trackName}`} id="ce-map">
          <span className="count">{nodes.length}</span>
        </CardHead>
        <div className="form">
          {tracks.length > 1 ? (
            <label className="form__row">
              <span className="form__label">สาย</span>
              <span className="pick">
                <select
                  className="select"
                  value={track}
                  disabled={dirty}
                  onChange={(e) =>
                    router.push(
                      `/manage/catalog?tab=maps&track=${e.target.value}`,
                    )
                  }
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.group})
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
              {dirty ? (
                <span className="field__help">บันทึกที่แก้ไว้ก่อน จึงเปลี่ยนสายได้</span>
              ) : null}
            </label>
          ) : null}
          <label className="form__row">
            <span className="form__label">ที่มาของหัวข้อ</span>
            <input
              className="input"
              value={source}
              maxLength={LIMITS.source}
              placeholder="เช่น ชื่อ roadmap หรือ เขียนโดยหัวหน้าสาย"
              onChange={(e) => setSource(e.target.value)}
            />
            <span className="field__help">
              แสดงใต้แผนที่ ให้คนอ่านรู้ว่าหัวข้อมาจากไหน
            </span>
          </label>
        </div>

        <p className="hint ce-map__help">
          แต่ละหัวข้อเลือกได้ว่าต้องรู้อะไรก่อน แผนที่จัดขั้นจากซ้ายไปขวาอัตโนมัติ
          หัวข้อที่ไม่ได้เลือกอะไร ต่อจากพื้นฐานของแล็บ
        </p>
        <ul className="ce-list">
          {nodes.map((n, i) => (
            <li key={n.id} className="ce-row">
              <div className="ce-row__top">
                <input
                  className="input"
                  value={n.name}
                  maxLength={LIMITS.name}
                  placeholder="ชื่อหัวข้อ"
                  aria-label="ชื่อหัวข้อ"
                  onChange={(e) => patch(i, { name: e.target.value })}
                />
                <RowTools
                  label={n.name || "หัวข้อนี้"}
                  first={i === 0}
                  last={i === nodes.length - 1}
                  onUp={() => setNodes((l) => move(l, i, -1))}
                  onDown={() => setNodes((l) => move(l, i, 1))}
                  onDelete={() => remove(i)}
                />
              </div>
              <details className="ce-after">
                <summary>
                  ต้องรู้ก่อน:{" "}
                  {n.after.filter((a) => a !== ROOT_ID).length
                    ? n.after
                        .filter((a) => a !== ROOT_ID)
                        .map(name)
                        .join(", ")
                    : "พื้นฐานของแล็บ"}
                </summary>
                <div className="ce-after__list">
                  {nodes
                    .filter((x) => x.id !== n.id)
                    .map((x) => (
                      <label key={x.id} className="check">
                        <input
                          type="checkbox"
                          checked={n.after.includes(x.id)}
                          onChange={(e) => {
                            const rest = n.after.filter(
                              (a) => a !== x.id && a !== ROOT_ID,
                            );
                            const next = e.target.checked
                              ? [...rest, x.id]
                              : rest;
                            patch(i, { after: next.length ? next : [ROOT_ID] });
                          }}
                        />
                        {x.name || "(ยังไม่ได้ตั้งชื่อ)"}
                      </label>
                    ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn"
          disabled={nodes.length >= LIMITS.nodes}
          onClick={add}
        >
          <Icon name="plus" />
          เพิ่มหัวข้อ
        </button>
      </section>

      <section className="card" aria-labelledby="ce-preview">
        <CardHead title="ตัวอย่างแผนที่" id="ce-preview" />
        {checked && "ok" in checked ? (
          <SkillMapView
            map={checked.ok}
            basicsDone={0}
            basicsTotal={basicsOf(catalog.skills).length}
            track={track}
            notes={{}}
            viewer={{ userId: "", committee: false }}
            preview
          />
        ) : (
          <p className="dash">{problem ?? "เพิ่มหัวข้อเพื่อดูแผนที่"}</p>
        )}
      </section>

      <section className="card ce-savecard">
        <SaveBar
          configKey={`map:${track}`}
          value={value}
          dirty={dirty}
          edited={catalog.edited.includes(`map:${track}`)}
          blocked={problem}
          warn={
            removed.length
              ? `จะลบ ${removed.length} หัวข้อ: ${removed.map((n) => n.name).join(", ")} ห้องคุยและผลงานที่ส่งตรวจของหัวข้อเหล่านี้จะไม่แสดงอีก`
              : undefined
          }
          onSaved={() => setSaved(value)}
        />
      </section>
    </>
  );
}
