"use client";

import {
  useImperativeHandle,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import {
  ROOM,
  ROOM_TYPES,
  fitItem,
  snap,
  type RoomItem,
} from "@/lib/room-format";
import type { StageApi } from "./room-3d";

// ผังห้องมองจากด้านบน วาดด้วย SVG ใช้จัดวางให้ตรงตำแหน่ง: ลากเพื่อย้าย ลากมุมเพื่อปรับขนาด
// หน่วยของ SVG คือเซนติเมตร จึงไม่ต้องแปลงพิกัด
const PAD = 14;
const MIN = 10;

const tone = (it: RoomItem) => {
  const t = ROOM_TYPES[it.type];
  if (it.type === "zone") return "zone";
  if (t.group === "plan") return "warn";
  if (t.group === "room") return "fix";
  if (it.code) return "coded";
  return t.storage ? "store" : "plain";
};
// วาดโซนก่อน ของบนพื้นตรงกลาง โครงห้องทับบนสุด
const layer = (it: RoomItem) =>
  it.type === "zone" ? 0 : ROOM_TYPES[it.type].group === "room" ? 2 : 1;
const CORNERS = ["nw", "ne", "sw", "se"] as const;
type Corner = (typeof CORNERS)[number];

export function Room2D({
  ref,
  items,
  selected,
  hot,
  bad,
  editing,
  onSelect,
  onDragStart,
  onMove,
}: {
  ref?: Ref<StageApi>;
  items: RoomItem[];
  selected: number | null;
  hot: number[];
  bad: number[]; // ของที่วางซ้อนกัน
  editing: boolean;
  onSelect: (id: number | null) => void;
  onDragStart: () => void;
  onMove: (id: number, next: Partial<RoomItem>) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    id: number;
    dx: number;
    dy: number;
    corner: Corner | null;
    started: boolean;
  } | null>(null);

  const toRoom = (clientX: number, clientY: number) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  useImperativeHandle(ref, () => ({
    pointAt(clientX, clientY) {
      const r = svg.current?.getBoundingClientRect();
      if (
        !r ||
        clientX < r.left ||
        clientX > r.right ||
        clientY < r.top ||
        clientY > r.bottom
      )
        return null;
      return toRoom(clientX, clientY);
    },
  }));

  const begin = (e: PointerEvent, it: RoomItem, corner: Corner | null) => {
    e.stopPropagation();
    onSelect(it.id);
    if (!editing) return;
    const p = toRoom(e.clientX, e.clientY);
    if (!p) return;
    drag.current = {
      id: it.id,
      dx: p.x - it.x,
      dy: p.y - it.y,
      corner,
      started: false,
    };
    svg.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    const it = d && items.find((i) => i.id === d.id);
    const p = toRoom(e.clientX, e.clientY);
    if (!d || !it || !p) return;
    let next: RoomItem;
    if (d.corner) {
      // มุมตรงข้ามอยู่กับที่
      const left = d.corner.endsWith("w");
      const top = d.corner.startsWith("n");
      const x1 = left ? Math.min(snap(p.x), it.x + it.w - MIN) : it.x;
      const y1 = top ? Math.min(snap(p.y), it.y + it.h - MIN) : it.y;
      const x2 = left ? it.x + it.w : Math.max(snap(p.x), it.x + MIN);
      const y2 = top ? it.y + it.h : Math.max(snap(p.y), it.y + MIN);
      const cx1 = Math.max(0, x1);
      const cy1 = Math.max(0, y1);
      next = {
        ...it,
        x: cx1,
        y: cy1,
        w: Math.min(ROOM.w, x2) - cx1,
        h: Math.min(ROOM.h, y2) - cy1,
      };
    } else next = fitItem({ ...it, x: p.x - d.dx, y: p.y - d.dy });
    if (
      next.x === it.x &&
      next.y === it.y &&
      next.w === it.w &&
      next.h === it.h
    )
      return;
    if (!d.started) {
      d.started = true;
      onDragStart();
    }
    onMove(it.id, { x: next.x, y: next.y, w: next.w, h: next.h });
  };
  // ลูกศร R และคีย์ลัดอื่นจัดการที่หน้า (room-client.tsx) ใช้ได้ทั้งสองมุมมอง
  const key = (e: KeyboardEvent, it: RoomItem) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onSelect(it.id);
  };

  const dim = hot.length > 0;
  const picked = editing ? items.find((i) => i.id === selected) : undefined;
  return (
    <svg
      ref={svg}
      className={editing ? "room2d is-editing" : "room2d"}
      viewBox={`${-PAD} ${-PAD} ${ROOM.w + PAD * 2} ${ROOM.h + PAD * 2}`}
      role="group"
      aria-label="ผังห้อง 503 มองจากด้านบน"
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <defs>
        <pattern
          id="room2d-grid"
          width="50"
          height="50"
          patternUnits="userSpaceOnUse"
        >
          <path d="M50 0H0V50" className="room2d__grid" />
        </pattern>
      </defs>
      <rect
        className="room2d__floor"
        width={ROOM.w}
        height={ROOM.h}
        onPointerDown={() => onSelect(null)}
      />
      <rect
        width={ROOM.w}
        height={ROOM.h}
        fill="url(#room2d-grid)"
        pointerEvents="none"
      />
      <rect className="room2d__wall" width={ROOM.w} height={ROOM.h} />
      {[...items]
        .sort((a, b) => layer(a) - layer(b))
        .map((it) => {
          const on = it.id === selected || hot.includes(it.id);
          const long = Math.max(it.w, it.h);
          const short = Math.min(it.w, it.h);
          const turn = it.h > it.w * 1.3;
          const cx = it.x + it.w / 2;
          const cy = it.y + it.h / 2;
          // ตัดชื่อให้พอดีความยาวของของ (ตัวอักษรไทยกว้างราว 10 หน่วยที่ขนาดนี้)
          const room = Math.floor(long / 10);
          const name =
            it.name.length > room
              ? `${it.name.slice(0, Math.max(1, room - 1))}…`
              : it.name;
          const two = Boolean(it.code) && short >= 44 && long >= 60;
          return (
            <g
              key={it.id}
              className={`room2d__it room2d__it--${tone(it)}${on ? " is-on" : dim ? " is-dim" : ""}${bad.includes(it.id) ? " is-bad" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${it.name}${it.code ? ` รหัส ${it.code}` : ""} ขนาด ${it.w} x ${it.h} ซม.`}
              aria-pressed={it.id === selected}
              onPointerDown={(e) => begin(e, it, null)}
              onKeyDown={(e) => key(e, it)}
            >
              <title>{it.name}</title>
              <rect
                x={it.x}
                y={it.y}
                width={it.w}
                height={it.h}
                rx={it.type === "zone" ? 8 : 3}
              />
              {long >= 45 && short >= 18 ? (
                <text
                  transform={`translate(${cx} ${cy})${turn ? " rotate(-90)" : ""}`}
                >
                  {two ? (
                    <>
                      <tspan x="0" dy="-0.45em" className="room2d__code">
                        {it.code}
                      </tspan>
                      <tspan x="0" dy="1.2em">
                        {name}
                      </tspan>
                    </>
                  ) : (
                    it.code || name
                  )}
                </text>
              ) : null}
            </g>
          );
        })}
      {picked
        ? CORNERS.map((c) => (
            <rect
              key={c}
              className={`room2d__grip room2d__grip--${c}`}
              x={(c.endsWith("w") ? picked.x : picked.x + picked.w) - 9}
              y={(c.startsWith("n") ? picked.y : picked.y + picked.h) - 9}
              width="18"
              height="18"
              rx="4"
              onPointerDown={(e) => begin(e, picked, c)}
            />
          ))
        : null}
      {picked ? (
        <text
          className="room2d__size"
          x={picked.x + picked.w / 2}
          y={Math.max(14, picked.y - 12)}
        >
          {picked.w} x {picked.h} ซม.
        </text>
      ) : null}
    </svg>
  );
}
