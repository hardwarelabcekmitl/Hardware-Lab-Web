"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/icons";
import { EvidenceBox } from "@/components/evidence-box";
import { NotesThread, type Viewer } from "@/components/notes-thread";
import type { Evidence } from "@/lib/evidence-format";
import type { Note } from "@/lib/notes";
import { ROOT_ID, stagesOf, type SkillMap } from "@/lib/roadmaps";

// แผนที่ทักษะของสายหนึ่ง: โหนดเรียงเป็นขั้นจากซ้ายไปขวา (บนจอแคบเรียงบนลงล่าง) เส้นชี้จากสิ่งที่ต้องรู้ก่อนไปสิ่งที่ต่อยอด
// กดโหนดแล้ว: ทางที่ต้องเรียนก่อนถูกระบายสี สิ่งที่ต่อยอดได้มีขอบเส้นประ ที่เหลือจางลง และแผงข้างบอกลำดับที่ควรเรียน
// แนวคิดจากแผนที่แบบ roadmap.sh และ skill tree: โหนดเรียงตามชั้นของความต้องการก่อน และบอกสิ่งที่ต้องรู้ก่อนในแผงรายละเอียดเลย ไม่ซ่อน
type Edge = { from: string; to: string; d: string; end: [number, number] };

export function SkillMapView({
  map,
  basicsDone,
  basicsTotal,
  track,
  notes,
  viewer,
  mine = [],
  canSubmit = false,
  preview = false,
}: {
  map: SkillMap;
  basicsDone: number;
  basicsTotal: number;
  track: string;
  notes: Record<string, Note[]>; // key = track:<สาย>:<โหนด>
  viewer: Viewer;
  mine?: Evidence[]; // ผลงานของฉันในสายนี้ (ตาราง skill_evidence)
  canSubmit?: boolean;
  preview?: boolean; // ตัวอย่างในหน้าแก้แผนที่: ไม่แสดงส่วนส่งผลงานและห้องคุย
}) {
  // หัวข้อที่กรรมการรับรองแล้ว และหัวข้อที่ส่งแล้วรอตรวจ
  const mark = (id: string) => {
    const t = `track:${track}:${id}`;
    const p = mine.filter((e) => e.target === t);
    if (p.some((e) => e.status === "approved")) return " is-done";
    if (p.some((e) => e.status === "pending")) return " is-wait";
    return "";
  };
  const stage = useMemo(() => stagesOf(map), [map]);
  const byId = useMemo(() => new Map(map.nodes.map((n) => [n.id, n])), [map]);
  const children = useMemo(() => {
    const c = new Map<string, string[]>();
    map.nodes.forEach((n) =>
      n.after.forEach((a) => c.set(a, [...(c.get(a) ?? []), n.id])),
    );
    return c;
  }, [map]);
  const columns = useMemo(() => {
    const cols: string[][] = [];
    map.nodes.forEach((n) => (cols[stage[n.id]] ??= []).push(n.id));
    return cols;
  }, [map, stage]);

  const [sel, setSel] = useState<string | null>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const inner = useRef<HTMLDivElement>(null);

  // ทุกอย่างที่ต้องรู้ก่อน (ไล่ย้อนขึ้นไปจนถึงพื้นฐาน) และทุกอย่างที่ต่อยอดได้
  const walk = useCallback((start: string, next: (id: string) => string[]) => {
    const out = new Set<string>();
    const stack = [...next(start)];
    while (stack.length) {
      const id = stack.pop()!;
      if (out.has(id)) continue;
      out.add(id);
      stack.push(...next(id));
    }
    return out;
  }, []);
  const before = useMemo(
    () =>
      sel ? walk(sel, (id) => byId.get(id)?.after ?? []) : new Set<string>(),
    [sel, byId, walk],
  );
  const after = useMemo(
    () => (sel ? walk(sel, (id) => children.get(id) ?? []) : new Set<string>()),
    [sel, children, walk],
  );

  // วาดเส้นจากตำแหน่งจริงของโหนด คำนวณใหม่เมื่อขนาดเปลี่ยน (หมุนจอ ย่อหน้าต่าง ฟอนต์โหลดเสร็จ)
  const draw = useCallback(() => {
    const box = inner.current;
    if (!box) return;
    const base = box.getBoundingClientRect();
    const across = window.matchMedia("(min-width: 48rem)").matches;
    const rect = (id: string) =>
      box
        .querySelector<HTMLElement>(`[data-node="${id}"]`)
        ?.getBoundingClientRect();
    const out: Edge[] = [];
    map.nodes.forEach((n) =>
      n.after.forEach((a) => {
        const p = rect(a);
        const q = rect(n.id);
        if (!p || !q) return;
        if (across) {
          const x1 = p.right - base.left,
            y1 = p.top + p.height / 2 - base.top;
          const x2 = q.left - base.left,
            y2 = q.top + q.height / 2 - base.top;
          const mx = (x1 + x2) / 2;
          out.push({
            from: a,
            to: n.id,
            d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`,
            end: [x2, y2],
          });
        } else {
          const x1 = p.left + p.width / 2 - base.left,
            y1 = p.bottom - base.top;
          const x2 = q.left + q.width / 2 - base.left,
            y2 = q.top - base.top;
          const my = (y1 + y2) / 2;
          out.push({
            from: a,
            to: n.id,
            d: `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`,
            end: [x2, y2],
          });
        }
      }),
    );
    setEdges(out);
    setSize({ w: box.scrollWidth, h: box.scrollHeight });
  }, [map]);

  useLayoutEffect(() => {
    draw();
    const ro = new ResizeObserver(draw);
    if (inner.current) ro.observe(inner.current);
    document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const state = (id: string) =>
    !sel
      ? ""
      : id === sel
        ? "is-sel"
        : before.has(id)
          ? "is-before"
          : after.has(id)
            ? "is-after"
            : "is-dim";
  const edgeLit = (e: Edge) =>
    sel !== null &&
    ((before.has(e.from) || e.from === sel) &&
    (before.has(e.to) || e.to === sel)
      ? "before"
      : (after.has(e.to) || e.to === sel) &&
          (after.has(e.from) || e.from === sel)
        ? "after"
        : "");

  const node = sel ? byId.get(sel) : null;
  // ลำดับที่ควรเรียนจนถึงหัวข้อนี้: ทุกอย่างที่ต้องรู้ก่อน เรียงตามขั้น
  const path = sel
    ? [...before]
        .filter((id) => id !== ROOT_ID)
        .sort((a, b) => stage[a] - stage[b])
    : [];

  return (
    <div className="smap">
      <div className="smap__canvas">
        <div className="smap__inner" ref={inner}>
          <svg
            className="smap__edges"
            width={size.w}
            height={size.h}
            aria-hidden="true"
          >
            {edges.map((e) => {
              const lit = edgeLit(e);
              return (
                <g
                  key={`${e.from}-${e.to}`}
                  className={`smap__edge${lit ? ` smap__edge--${lit}` : ""}${sel && !lit ? " smap__edge--dim" : ""}`}
                >
                  <path d={e.d} />
                  <circle cx={e.end[0]} cy={e.end[1]} r={3} />
                </g>
              );
            })}
          </svg>
          <ol className="smap__cols">
            {columns.map((ids, i) => (
              <li key={i} className="smap__col">
                <span className="smap__stage">
                  {i === 0 ? "เริ่ม" : `ขั้นที่ ${i}`}
                </span>
                <ul className="smap__nodes">
                  {ids.map((id) => {
                    const n = byId.get(id)!;
                    const isRoot = id === ROOT_ID;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          data-node={id}
                          className={`smap__node ${isRoot ? "smap__node--root " : ""}${state(id)}${isRoot ? "" : mark(id)}`}
                          aria-pressed={sel === id}
                          onClick={() => setSel(sel === id ? null : id)}
                        >
                          <span>{n.name}</span>
                          {notes[`track:${track}:${id}`]?.length ? (
                            <span className="smap__meta">
                              <Icon name="chat" className="icon--sm" />{" "}
                              {notes[`track:${track}:${id}`].length}
                            </span>
                          ) : null}
                          {isRoot ? (
                            <span className="smap__meta">
                              ของฉัน {basicsDone}/{basicsTotal}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <aside className="smap__panel" aria-live="polite">
        {node ? (
          <>
            <p className="smap__kicker">
              {node.id === ROOT_ID ? "จุดเริ่ม" : `ขั้นที่ ${stage[node.id]}`}
            </p>
            <h3 className="smap__title">{node.name}</h3>
            {node.note ? <p className="smap__note">{node.note}</p> : null}
            {node.id === ROOT_ID ? (
              <Link className="btn btn--primary" href="/basics">
                ดูรายการพื้นฐาน
              </Link>
            ) : (
              <>
                <div className="smap__block">
                  <h4 className="smap__h">เส้นทางที่ควรเรียนก่อน</h4>
                  <ol className="smap__path">
                    <li>
                      <button
                        type="button"
                        className="smap__step"
                        onClick={() => setSel(ROOT_ID)}
                      >
                        พื้นฐานของแล็บ
                      </button>
                    </li>
                    {path.map((id) => (
                      <li key={id}>
                        <button
                          type="button"
                          className="smap__step"
                          onClick={() => setSel(id)}
                        >
                          {byId.get(id)!.name}
                        </button>
                      </li>
                    ))}
                    <li>
                      <span className="smap__step is-here">{node.name}</span>
                    </li>
                  </ol>
                </div>
              </>
            )}
            <div className="smap__block">
              <h4 className="smap__h">ต่อยอดไป</h4>
              {(children.get(node.id) ?? []).length ? (
                <div className="chips">
                  {(children.get(node.id) ?? []).map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="chip chip--link smap__chip"
                      onClick={() => setSel(id)}
                    >
                      {byId.get(id)!.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="smap__note">เป็นปลายทางของสายนี้</p>
              )}
            </div>
            {node.id !== ROOT_ID && !preview ? (
              <div className="smap__block smap__block--notes">
                <h4 className="smap__h">ผลงานของฉัน</h4>
                <EvidenceBox
                  key={`ev-${node.id}`}
                  target={`track:${track}:${node.id}`}
                  mine={mine.filter(
                    (e) => e.target === `track:${track}:${node.id}`,
                  )}
                  canSubmit={canSubmit}
                />
              </div>
            ) : null}
            {node.id !== ROOT_ID && !preview ? (
              <div className="smap__block smap__block--notes">
                <h4 className="smap__h">ห้องคุย</h4>
                <NotesThread
                  channel={node.name}
                  key={node.id}
                  target={`track:${track}:${node.id}`}
                  notes={notes[`track:${track}:${node.id}`] ?? []}
                  viewer={viewer}
                  compact
                />
              </div>
            ) : null}
            <button
              type="button"
              className="more-link smap__clear"
              onClick={() => setSel(null)}
            >
              <Icon name="x" className="icon--sm" />
              ดูทั้งแผนที่
            </button>
          </>
        ) : (
          <>
            <h3 className="smap__title">ควรเรียนอะไรก่อน</h3>
            <p className="smap__note">
              เลือกหัวข้อในแผนที่ เพื่อดูว่าต้องรู้อะไรก่อน และต่อยอดไปเรื่องใดได้
            </p>
            <ul className="smap__legend">
              <li>
                <span className="smap__key smap__key--sel" />
                หัวข้อที่เลือก
              </li>
              <li>
                <span className="smap__key smap__key--before" />
                ต้องรู้ก่อน
              </li>
              <li>
                <span className="smap__key smap__key--after" />
                ต่อยอดไปได้
              </li>
              {preview ? null : (
                <>
                  <li>
                    <span className="smap__key smap__key--done" />
                    กรรมการรับรองแล้ว
                  </li>
                  <li>
                    <span className="smap__key smap__key--wait" />
                    ส่งผลงานแล้ว รอตรวจ
                  </li>
                </>
              )}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
