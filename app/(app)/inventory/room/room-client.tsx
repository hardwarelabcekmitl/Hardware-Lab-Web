"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import type { Inventory } from "@/lib/inventory";
import { availableQty, type InvItem } from "@/lib/inventory-format";
import {
  ROOM,
  ROOM_GROUPS,
  ROOM_TYPES,
  cleanRoom,
  codesInside,
  fitItem,
  holderOf,
  nextRoomId,
  overlapping,
  rotateItem,
  type RoomDoc,
  type RoomItem,
  type RoomKind,
  type RoomTab,
} from "@/lib/room-format";
import { saveRoom } from "./actions";
import { Room2D } from "./room-2d";
import { Room3D, type StageApi } from "./room-3d";

const TABS: [RoomTab, string][] = [
  ["current", "ผังปัจจุบัน"],
  ["plan", "แผนใหม่"],
];
// ผังที่แก้ค้างไว้เก็บในเบราว์เซอร์จนกว่าจะบันทึกลงฐานข้อมูลสำเร็จ รีเฟรชหน้าแล้วจึงไม่หาย
const BACKUP = "hwlab-room503-draft";
const SAVE_DELAY = 900;
const GHOST = 0.45; // พิกเซลต่อเซนติเมตรของเงาที่ลากจากแถบของ
const KINDS = Object.keys(ROOM_TYPES) as RoomKind[];
// คีย์ลัดของโหมดแก้ผัง ใช้ได้เมื่อไม่ได้พิมพ์อยู่ในช่องกรอก (ตัวจัดการอยู่ใน keys ด้านล่าง ต้องตรงกัน)
const SHORTCUTS: [string, string][] = [
  ["R", "หมุนของที่เลือก 90 องศา"],
  ["ลูกศร", "ขยับ 5 ซม. กด Shift ค้างเพื่อขยับ 25 ซม."],
  ["Delete", "นำของที่เลือกออก"],
  ["Ctrl D", "ทำสำเนา"],
  ["Ctrl Z", "เลิกทำ กด Shift ด้วยเพื่อทำซ้ำ"],
  ["V", "สลับ 3 มิติกับมองจากด้านบน"],
  ["Esc", "เลิกเลือก"],
];

const qtyLine = (i: InvItem, inv: Inventory) =>
  i.status === "repair"
    ? "ส่งซ่อม"
    : i.kind === "tool"
      ? `พร้อมยืม ${availableQty(i, inv.holders)} จาก ${i.qty} ${i.unit}`
      : `คงเหลือ ${i.qty} ${i.unit}`;
const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function RoomClient({
  doc: stored,
  inv,
  committee,
  canSave,
  initialLoc,
}: {
  doc: RoomDoc;
  inv: Inventory;
  committee: boolean;
  canSave: boolean; // กรรมการและไม่ได้อยู่ในโหมดข้อมูลตัวอย่าง
  initialLoc: string | null;
}) {
  const first = holderOf(initialLoc, stored.current, inv.locations);
  const [doc, setDoc] = useState(stored);
  const [tab, setTab] = useState<RoomTab>(
    !stored.current.length && stored.plan.length ? "plan" : "current",
  );
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [sel, setSel] = useState<number | null>(first?.id ?? null);
  const [loc, setLoc] = useState<string | null>(first ? initialLoc : null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(false);
  const [group, setGroup] = useState("furn");
  const [carry, setCarry] = useState<RoomKind | null>(null); // ชนิดที่กำลังลากจากแถบของ
  // การบันทึก: rev เพิ่มทุกครั้งที่ผังเปลี่ยน savedRev คือรุ่นล่าสุดที่อยู่ในฐานข้อมูลแล้ว
  const [rev, setRev] = useState(0);
  const [savedRev, setSavedRev] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [hist, setHist] = useState({ undo: 0, redo: 0 });

  const docRef = useRef(doc);
  const revRef = useRef(rev);
  const past = useRef<RoomDoc[]>([]);
  const future = useRef<RoomDoc[]>([]);
  const stage = useRef<StageApi>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLLIElement>(null);
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  const nudged = useRef(0); // เวลาที่กดลูกศรครั้งล่าสุด

  useEffect(() => {
    docRef.current = doc;
    revRef.current = rev;
  }, [doc, rev]);

  const items = doc[tab];
  const picked = items.find((i) => i.id === sel) ?? null;
  const bad = useMemo(
    () => (editing ? overlapping(items) : []),
    [editing, items],
  );
  const stock = useMemo(
    () => inv.items.filter((i) => i.status !== "retired"),
    [inv.items],
  );
  const found = useMemo(() => {
    const text = q.trim().toLowerCase();
    if (!text || editing) return [];
    return stock
      .filter((i) =>
        [i.name, i.code ?? "", i.category, i.location ?? ""].some((x) =>
          x.toLowerCase().includes(text),
        ),
      )
      .slice(0, 30)
      .map((i) => ({
        item: i,
        at: holderOf(i.location, items, inv.locations),
      }));
  }, [q, editing, stock, items, inv.locations]);
  const hot = useMemo(
    () => [...new Set(found.flatMap((f) => (f.at ? [f.at.id] : [])))],
    [found],
  );

  // ── ประวัติและการแก้ ──
  const remember = useCallback(() => {
    past.current.push(docRef.current);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    setHist({ undo: past.current.length, redo: 0 });
  }, []);
  // fn แก้รายการของแท็บที่เปิดอยู่ keep = จำรุ่นก่อนไว้ให้เลิกทำได้ (การลากจำครั้งเดียวตอนเริ่มลาก)
  const edit = useCallback(
    (fn: (list: RoomItem[]) => RoomItem[], keep = true) => {
      if (keep) remember();
      setDoc((d) => ({ ...d, [tab]: fn(d[tab]) }));
      setRev((r) => r + 1);
    },
    [remember, tab],
  );
  const move = useCallback(
    (id: number, next: Partial<RoomItem>) =>
      edit(
        (list) => list.map((i) => (i.id === id ? { ...i, ...next } : i)),
        false,
      ),
    [edit],
  );
  const select = useCallback((id: number | null, at: string | null = null) => {
    setSel(id);
    setLoc(at);
  }, []);
  const replace = (next: RoomDoc) => {
    remember();
    setDoc(next);
    setRev((r) => r + 1);
  };
  const step = (from: RoomDoc[], to: RoomDoc[]) => {
    const next = from.pop();
    if (!next) return;
    to.push(docRef.current);
    setDoc(next);
    setRev((r) => r + 1);
    setHist({ undo: past.current.length, redo: future.current.length });
  };
  const undo = () => step(past.current, future.current);
  const redo = () => step(future.current, past.current);

  const add = (type: RoomKind, at?: { x: number; y: number }) => {
    const t = ROOM_TYPES[type];
    const id = nextRoomId([...docRef.current.current, ...docRef.current.plan]);
    const item = fitItem({
      id,
      type,
      name: t.label,
      code: "",
      x: (at?.x ?? ROOM.w / 2) - t.w / 2,
      y: (at?.y ?? ROOM.h / 2) - t.h / 2,
      w: t.w,
      h: t.h,
      note: "",
    });
    edit((list) => [...list, item]);
    select(id);
  };
  const remove = (id: number) => {
    edit((list) => list.filter((i) => i.id !== id));
    select(null);
  };
  const duplicate = (it: RoomItem) => {
    const id = nextRoomId([...docRef.current.current, ...docRef.current.plan]);
    edit((list) => [
      ...list,
      fitItem({ ...it, id, x: it.x + 20, y: it.y + 20 }),
    ]);
    select(id);
  };
  const turn = (it: RoomItem) =>
    edit((list) => list.map((i) => (i.id === it.id ? rotateItem(i) : i)));

  // ── บันทึกอัตโนมัติ ──
  useEffect(() => {
    if (!canSave || rev === savedRev) return;
    try {
      localStorage.setItem(BACKUP, JSON.stringify(doc));
    } catch {
      // เบราว์เซอร์ไม่ให้เก็บ: ยังบันทึกลงฐานข้อมูลตามปกติ
    }
    const mine = rev;
    const timer = setTimeout(async () => {
      setSaving(true);
      const res = await saveRoom(doc).catch(() => ({
        error: "บันทึกผังไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่",
      }));
      setSaving(false);
      if (res.error) return setSaveError(res.error);
      setSaveError("");
      setSavedRev(mine);
      setSavedAt(
        new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      if (revRef.current === mine)
        try {
          localStorage.removeItem(BACKUP);
        } catch {
          // ไม่เป็นไร
        }
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [canSave, rev, savedRev, doc]);

  // เปิดหน้ามาแล้วมีผังที่แก้ค้างไว้ในเบราว์เซอร์นี้: นำกลับมาและบันทึกต่อ
  useEffect(() => {
    if (!canSave) return;
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(BACKUP);
        if (!raw) return;
        const kept = cleanRoom(JSON.parse(raw));
        if (!kept.current.length && !kept.plan.length) return;
        if (JSON.stringify(kept) === JSON.stringify(docRef.current))
          return localStorage.removeItem(BACKUP);
        setDoc(kept);
        setRev((r) => r + 1);
        setEditing(true);
        setNotice("นำผังที่แก้ค้างไว้ในเบราว์เซอร์นี้กลับมาแล้ว และกำลังบันทึกให้");
      } catch {
        // อ่านไม่ได้: ใช้ผังจากฐานข้อมูล
      }
    });
  }, [canSave]);

  // กล่องที่ถูกชี้ เลื่อนให้เห็นในแผง
  useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest" });
  }, [loc, sel]);

  // ── คีย์ลัดของโหมดแก้ผัง ──
  useEffect(() => {
    keys.current = (e) => {
      if (!editing || typing(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") {
        e.preventDefault();
        return e.shiftKey ? redo() : undo();
      }
      if (mod && k === "y") {
        e.preventDefault();
        return redo();
      }
      if (k === "escape") return select(null);
      if (!mod && k === "v") return setView((x) => (x === "3d" ? "2d" : "3d"));
      if (!picked) return;
      if (mod && k === "d") {
        e.preventDefault();
        return duplicate(picked);
      }
      if (mod) return;
      if (k === "delete" || k === "backspace") {
        e.preventDefault();
        return remove(picked.id);
      }
      if (k === "r") return turn(picked);
      const by = e.shiftKey ? 25 : 5;
      const arrow: Record<string, [number, number]> = {
        arrowleft: [-by, 0],
        arrowright: [by, 0],
        arrowup: [0, -by],
        arrowdown: [0, by],
      };
      const d = arrow[k];
      if (!d) return;
      e.preventDefault();
      const next = fitItem({
        ...picked,
        x: picked.x + d[0],
        y: picked.y + d[1],
      });
      if (next.x === picked.x && next.y === picked.y) return;
      // กดลูกศรรัว ๆ นับเป็นการย้ายครั้งเดียว เลิกทำทีเดียวกลับที่เดิม
      if (e.timeStamp - nudged.current > 900) remember();
      nudged.current = e.timeStamp;
      move(picked.id, { x: next.x, y: next.y });
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  // ── ลากของจากแถบมาวางบนผัง ──
  const lift = (e: ReactPointerEvent, type: RoomKind) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const from = [e.clientX, e.clientY];
    let far = false;
    const put = (x: number, y: number) => {
      if (ghost.current)
        ghost.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    };
    const onMove = (m: PointerEvent) => {
      if (!far && Math.hypot(m.clientX - from[0], m.clientY - from[1]) < 6)
        return;
      if (!far) {
        far = true;
        setCarry(type);
      }
      put(m.clientX, m.clientY);
    };
    const onUp = (u: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setCarry(null);
      if (u.type === "pointercancel") return;
      // กดเฉย ๆ = วางกลางห้อง ลากมาปล่อย = วางตรงที่ปล่อย ปล่อยนอกผัง = ไม่วาง
      if (!far) return add(type);
      const at = stage.current?.pointAt(u.clientX, u.clientY);
      if (at) add(type, at);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    requestAnimationFrame(() => put(from[0], from[1]));
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setNotice("");
    try {
      const next = cleanRoom(JSON.parse(await file.text()));
      if (!next.current.length && !next.plan.length)
        return setSaveError("ไม่พบผังในไฟล์นี้ ใช้ไฟล์ JSON ที่ส่งออกจากเครื่องมือผังห้อง");
      replace(next);
      select(null);
      setNotice(
        `นำเข้าแล้ว ผังปัจจุบัน ${next.current.length} ชิ้น แผนใหม่ ${next.plan.length} ชิ้น กดเลิกทำได้ถ้าไม่ใช่ไฟล์ที่ต้องการ`,
      );
    } catch {
      setSaveError("อ่านไฟล์ไม่ได้ ใช้ไฟล์ JSON ที่ส่งออกจากเครื่องมือผังห้อง");
    }
  };

  const coded = items.filter((i) => i.code);
  const boxes = picked ? codesInside(picked.code, inv.locations) : [];
  const shownTabs = editing || doc.plan.length ? TABS : TABS.slice(0, 1);
  const status = !canSave
    ? editing
      ? "โหมดตัวอย่าง ไม่บันทึก"
      : ""
    : saveError
      ? ""
      : saving || rev !== savedRev
        ? "กำลังบันทึก"
        : savedAt
          ? `บันทึกแล้ว ${savedAt}`
          : editing
            ? "บันทึกอัตโนมัติ"
            : "";

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ผังห้อง 503</h1>
            <p className="lede">
              {editing
                ? "ลากของจากแถบมาวางในผัง ลากเพื่อย้าย ทุกการแก้บันทึกอัตโนมัติ"
                : "ตู้และชั้นแต่ละตัวอยู่ตรงไหน และเก็บอุปกรณ์อะไร ค้นหาอุปกรณ์แล้วผังจะชี้ตู้ที่เก็บให้"}
            </p>
          </div>
        </div>
        {status ? (
          <span className="room__save" role="status">
            {status}
          </span>
        ) : null}
        {editing ? (
          <>
            <button
              className="btn"
              type="button"
              disabled={!hist.undo}
              onClick={undo}
            >
              เลิกทำ
            </button>
            <button
              className="btn"
              type="button"
              disabled={!hist.redo}
              onClick={redo}
            >
              ทำซ้ำ
            </button>
            <button
              className="btn btn--primary"
              type="button"
              onClick={() => {
                setEditing(false);
                select(null);
              }}
            >
              <Icon name="check" />
              เสร็จ
            </button>
          </>
        ) : (
          <>
            <Link className="btn" href="/inventory">
              รายการอุปกรณ์
            </Link>
            {committee ? (
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setEditing(true);
                  setQ("");
                  select(null);
                }}
              >
                <Icon name="pencil" />
                แก้ผัง
              </button>
            ) : null}
          </>
        )}
      </section>

      {saveError ? (
        <p className="form__error room__msg" role="alert">
          <span>{saveError} ผังที่แก้ยังเก็บอยู่ในเบราว์เซอร์นี้ รีเฟรชหน้าแล้วไม่หาย</span>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setSaveError("");
              setRev((r) => r + 1);
            }}
          >
            ลองบันทึกอีกครั้ง
          </button>
        </p>
      ) : null}
      {notice ? (
        <p className="form__ok" role="status">
          {notice}
        </p>
      ) : null}

      {!items.length && !editing && !doc.plan.length ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีผังห้อง</h3>
            <p>
              {committee
                ? "เริ่มได้ที่ปุ่มแก้ผัง แล้วลากตู้และโต๊ะจากแถบมาวาง หรือนำเข้าไฟล์จากเครื่องมือผังห้อง"
                : "กรรมการแล็บจะเพิ่มผังหลังจัดห้อง ระหว่างนี้ค้นหาอุปกรณ์ได้ที่หน้ารายการอุปกรณ์"}
            </p>
          </div>
        </section>
      ) : (
        <div className="room">
          <section className="card" aria-labelledby="room-stage">
            <CardHead title="ผัง" id="room-stage">
              <span className="count">{items.length}</span>
              {bad.length ? (
                <span className="chip chip--want">
                  วางซ้อนกัน {bad.length} ชิ้น
                </span>
              ) : null}
            </CardHead>
            <div className="filterbar">
              {shownTabs.length > 1 ? (
                <div className="seg" role="radiogroup" aria-label="ผังที่ดู">
                  {shownTabs.map(([value, label]) => (
                    <label key={value} className="seg__opt">
                      <input
                        type="radio"
                        name="room-tab"
                        checked={tab === value}
                        onChange={() => {
                          setTab(value);
                          select(null);
                        }}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              ) : null}
              <div className="seg" role="radiogroup" aria-label="มุมมอง">
                {(
                  [
                    ["3d", "3 มิติ"],
                    ["2d", "มองจากด้านบน"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="seg__opt">
                    <input
                      type="radio"
                      name="room-view"
                      checked={view === value}
                      onChange={() => setView(value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              {editing ? (
                <div
                  className="seg"
                  role="radiogroup"
                  aria-label="กลุ่มของที่เพิ่มได้"
                >
                  {ROOM_GROUPS.map(([value, label]) => (
                    <label key={value} className="seg__opt">
                      <input
                        type="radio"
                        name="room-group"
                        checked={group === value}
                        onChange={() => setGroup(value)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              ) : null}
            </div>

            {editing ? (
              <div className="rpal">
                <ul className="rpal__list">
                  {KINDS.filter((k) => ROOM_TYPES[k].group === group).map(
                    (k) => {
                      const t = ROOM_TYPES[k];
                      return (
                        <li key={k}>
                          <button
                            type="button"
                            className="rpal__it"
                            title={`${t.label} ${t.w} x ${t.h} ซม. สูง ${t.tall} ซม. ลากไปวางในผัง`}
                            onPointerDown={(e) => lift(e, k)}
                            // กดด้วยคีย์บอร์ด (ไม่มีการลาก) = วางกลางห้อง
                            onClick={(e) => e.detail === 0 && add(k)}
                          >
                            <svg
                              className="rpal__shape"
                              viewBox="0 0 96 48"
                              aria-hidden="true"
                            >
                              <rect
                                x={48 - (t.w * 0.3) / 2}
                                y={24 - (t.h * 0.3) / 2}
                                width={t.w * 0.3}
                                height={Math.max(4, t.h * 0.3)}
                                rx="2"
                              />
                            </svg>
                            <span className="rpal__name">{t.label}</span>
                          </button>
                        </li>
                      );
                    },
                  )}
                </ul>
              </div>
            ) : null}

            {editing ? (
              <div className="room__bar">
                {picked ? (
                  <>
                    <span className="room__bar-name">{picked.name}</span>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => turn(picked)}
                    >
                      หมุน 90 องศา
                    </button>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => duplicate(picked)}
                    >
                      ทำสำเนา
                    </button>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => remove(picked.id)}
                    >
                      นำออก
                    </button>
                  </>
                ) : (
                  <span className="room__bar-hint">
                    ลากของจากแถบด้านบนมาวาง หรือกดของในผังเพื่อหมุน ทำสำเนา และนำออก
                  </span>
                )}
              </div>
            ) : null}

            <div className="room__stage">
              {view === "3d" ? (
                <Room3D
                  ref={stage}
                  items={items}
                  selected={sel}
                  hot={hot}
                  bad={bad}
                  editing={editing}
                  onSelect={select}
                  onDragStart={remember}
                  onMove={move}
                  onFail={() => setView("2d")}
                />
              ) : (
                <Room2D
                  ref={stage}
                  items={items}
                  selected={sel}
                  hot={hot}
                  bad={bad}
                  editing={editing}
                  onSelect={select}
                  onDragStart={remember}
                  onMove={move}
                />
              )}
            </div>
            <p className="field__help">
              {editing
                ? view === "3d"
                  ? "ลากของเพื่อย้าย ลากที่ว่างเพื่อหมุนมุมมอง ปรับขนาดด้วยการลากมุมได้ในมุมมองจากด้านบน คีย์ลัดอยู่ในแผงด้านข้าง"
                  : "ลากของเพื่อย้าย ลากมุมเพื่อปรับขนาด คีย์ลัดอยู่ในแผงด้านข้าง"
                : view === "3d"
                  ? "ลากเพื่อหมุน เลื่อนเพื่อซูม กดที่ตู้เพื่อดูอุปกรณ์ที่เก็บไว้ ตู้สีเข้มคือตู้ที่มีรหัสตำแหน่ง"
                  : "กดที่ตู้เพื่อดูอุปกรณ์ที่เก็บไว้ ตู้สีเข้มคือตู้ที่มีรหัสตำแหน่ง"}
            </p>
          </section>

          <div className="stack">
            {editing ? (
              <>
                <section className="card" aria-labelledby="room-edit">
                  <CardHead
                    title={picked ? "ของที่เลือก" : "ยังไม่ได้เลือกของ"}
                    id="room-edit"
                  />
                  {picked ? (
                    <Inspector
                      key={picked.id}
                      item={picked}
                      locations={inv.locations.map((l) => l.code)}
                      onFocus={remember}
                      onPatch={(next) => move(picked.id, next)}
                    />
                  ) : (
                    <p className="dash">
                      กดที่ของในผังเพื่อแก้ชื่อ ขนาด และรหัสตำแหน่ง
                      หรือลากของชิ้นใหม่จากแถบเหนือผังมาวาง
                    </p>
                  )}
                </section>
                <section className="card" aria-labelledby="room-keys">
                  <CardHead title="คีย์ลัด" id="room-keys" />
                  <dl className="rkeys">
                    {SHORTCUTS.map(([key, what]) => (
                      <div key={key}>
                        <dt>
                          <kbd>{key}</kbd>
                        </dt>
                        <dd>{what}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
                <section className="card" aria-labelledby="room-file">
                  <CardHead title="ทั้งผัง" id="room-file" />
                  <div className="ia-import">
                    <label className="btn">
                      <Icon name="upload" />
                      นำเข้าไฟล์ผังห้อง
                      <input
                        className="visually-hidden"
                        type="file"
                        accept=".json,application/json"
                        onChange={(e) => {
                          void importFile(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {tab === "plan" &&
                    !doc.plan.length &&
                    doc.current.length ? (
                      <button
                        className="btn"
                        type="button"
                        onClick={() =>
                          replace({
                            ...doc,
                            plan: doc.current.map((i) => ({ ...i })),
                          })
                        }
                      >
                        คัดลอกจากผังปัจจุบัน
                      </button>
                    ) : null}
                  </div>
                  <p className="field__help">
                    ไฟล์ผังห้องคือไฟล์ JSON จากเมนูส่งออกของเครื่องมือผังห้อง
                    การนำเข้าจะแทนผังทั้งสองแท็บ
                  </p>
                </section>
              </>
            ) : (
              <>
                <section className="card" aria-labelledby="room-find">
                  <CardHead title="ค้นหาอุปกรณ์" id="room-find">
                    {found.length ? (
                      <span className="count">{found.length}</span>
                    ) : null}
                  </CardHead>
                  <label className="searchbox">
                    <Icon name="search" />
                    <input
                      type="search"
                      value={q}
                      placeholder="ชื่อ รหัส หมวด หรือรหัสตำแหน่ง"
                      aria-label="ค้นหาอุปกรณ์ในผัง"
                      onChange={(e) => {
                        setQ(e.target.value);
                        // เริ่มค้นหาใหม่: เลิกเลือกตู้เดิม ให้ผังเน้นเฉพาะตู้ที่ตรงคำค้น
                        if (e.target.value.trim()) select(null);
                      }}
                    />
                  </label>
                  {q.trim() ? (
                    found.length ? (
                      <ul className="adm-list room__found">
                        {found.map(({ item, at }) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              className="adm-row"
                              disabled={!at}
                              onClick={() => at && select(at.id, item.location)}
                            >
                              <span className="adm-row__main">
                                <span className="adm-row__name">
                                  {item.name}
                                </span>
                                <span className="adm-row__meta">
                                  {[
                                    item.code,
                                    item.location
                                      ? `ตำแหน่ง ${item.location}`
                                      : "ยังไม่ระบุตำแหน่ง",
                                    at
                                      ? at.name
                                      : item.location
                                        ? "ตำแหน่งนี้ยังไม่อยู่ในผัง"
                                        : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" / ")}
                                </span>
                              </span>
                              <span className="adm-row__state">
                                {qtyLine(item, inv)}
                              </span>
                              {at ? (
                                <Icon
                                  name="pin"
                                  className="icon--sm adm-row__go"
                                />
                              ) : (
                                <span />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="dash room__none">ไม่พบอุปกรณ์ที่ตรงกับคำค้น</p>
                    )
                  ) : null}
                </section>

                <section className="card" aria-labelledby="room-pick">
                  {picked ? (
                    <>
                      <CardHead title={picked.name} id="room-pick">
                        {picked.code ? (
                          <span className="chip chip--teach">
                            {picked.code}
                          </span>
                        ) : null}
                      </CardHead>
                      <p className="room__sub">
                        {ROOM_TYPES[picked.type].label} ขนาด {picked.w} x{" "}
                        {picked.h} ซม.
                        {picked.note ? ` ${picked.note}` : ""}
                      </p>
                      {boxes.length ? (
                        <ul className="rboxes">
                          {boxes.map((code) => {
                            const here = stock.filter(
                              (i) => i.location === code,
                            );
                            const name = inv.locations.find(
                              (l) => l.code === code,
                            )?.name;
                            return (
                              <li
                                key={code}
                                ref={code === loc ? active : undefined}
                                className={code === loc ? "rbox is-on" : "rbox"}
                              >
                                <span className="rbox__head">
                                  <span className="rbox__code">{code}</span>
                                  {name ? <span>{name}</span> : null}
                                  <span className="rbox__n">
                                    {here.length} รายการ
                                  </span>
                                </span>
                                {here.length ? (
                                  <ul className="rbox__items">
                                    {here.map((i) => (
                                      <li key={i.id}>
                                        <span>
                                          {i.name}
                                          {i.code ? (
                                            <span className="inv__code">
                                              {" "}
                                              {i.code}
                                            </span>
                                          ) : null}
                                        </span>
                                        <span className="rbox__qty">
                                          {qtyLine(i, inv)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="dash">
                          ยังไม่ได้ผูกรหัสตำแหน่งกับของชิ้นนี้
                          {committee ? " ผูกได้ที่ปุ่มแก้ผัง" : ""}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <CardHead title="ตู้และชั้นที่มีรหัส" id="room-pick">
                        <span className="count">{coded.length}</span>
                      </CardHead>
                      {coded.length ? (
                        <ul className="adm-list">
                          {coded.map((it) => (
                            <li key={it.id}>
                              <button
                                type="button"
                                className="adm-row"
                                onClick={() => select(it.id)}
                              >
                                <span className="adm-row__main">
                                  <span className="adm-row__name">
                                    {it.name}
                                  </span>
                                  <span className="adm-row__meta">
                                    {ROOM_TYPES[it.type].label}
                                  </span>
                                </span>
                                <span className="adm-row__state">
                                  {it.code}
                                </span>
                                <Icon
                                  name="pin"
                                  className="icon--sm adm-row__go"
                                />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="dash">
                          ยังไม่มีตู้ที่ผูกรหัสตำแหน่ง เมื่อผูกแล้วอุปกรณ์ในตำแหน่งนั้นจะแสดงที่นี่
                        </p>
                      )}
                    </>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      )}

      {carry ? (
        <div
          className="rghost"
          ref={ghost}
          style={{
            width: ROOM_TYPES[carry].w * GHOST,
            height: Math.max(14, ROOM_TYPES[carry].h * GHOST),
          }}
        >
          {ROOM_TYPES[carry].label}
        </div>
      ) : null}
    </div>
  );
}

// ช่องแก้ของที่เลือก: ชื่อ ชนิด รหัสตำแหน่ง ขนาด ตำแหน่ง และหมายเหตุ ทุกช่องมีผลทันที
function Inspector({
  item,
  locations,
  onFocus,
  onPatch,
}: {
  item: RoomItem;
  locations: string[];
  onFocus: () => void; // เริ่มแก้ช่องหนึ่ง: จำรุ่นก่อนไว้ให้เลิกทำได้
  onPatch: (next: Partial<RoomItem>) => void;
}) {
  const n = (v: string, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  return (
    <div className="form">
      <label className="form__row">
        <span className="form__label">ชื่อ</span>
        <input
          className="input"
          maxLength={60}
          value={item.name}
          onFocus={onFocus}
          onChange={(e) => onPatch({ name: e.target.value })}
        />
      </label>
      <label className="form__row">
        <span className="form__label">ชนิด</span>
        <span className="pick">
          <select
            className="select"
            value={item.type}
            onFocus={onFocus}
            onChange={(e) => onPatch({ type: e.target.value as RoomKind })}
          >
            {ROOM_GROUPS.map(([g, label]) => (
              <optgroup key={g} label={label}>
                {KINDS.filter((k) => ROOM_TYPES[k].group === g).map((k) => (
                  <option key={k} value={k}>
                    {ROOM_TYPES[k].label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <Icon name="chevron" />
        </span>
      </label>
      <label className="form__row">
        <span className="form__label">รหัสตำแหน่ง (ไม่บังคับ)</span>
        <input
          className="input"
          maxLength={24}
          autoComplete="off"
          list="room-locations"
          value={item.code}
          onFocus={onFocus}
          onChange={(e) => onPatch({ code: e.target.value.trim() })}
        />
        <datalist id="room-locations">
          {locations.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <span className="field__help">
          ใช้รหัสเดียวกับตำแหน่งจัดเก็บในทะเบียนอุปกรณ์ อุปกรณ์ในตำแหน่งนี้จะแสดงเมื่อกดที่ของชิ้นนี้
        </span>
      </label>
      <div className="form__two room__dims">
        {(
          [
            ["w", "กว้าง (ซม.)", 10, ROOM.w],
            ["h", "ลึก (ซม.)", 10, ROOM.h],
            ["x", "ห่างผนังซ้าย", 0, ROOM.w - item.w],
            ["y", "ห่างผนังบน", 0, ROOM.h - item.h],
          ] as const
        ).map(([k, label, min, max]) => (
          <label key={k} className="form__row">
            <span className="form__label">{label}</span>
            <input
              className="input input--num"
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={5}
              value={item[k]}
              onFocus={onFocus}
              onChange={(e) => onPatch({ [k]: n(e.target.value, min, max) })}
            />
          </label>
        ))}
      </div>
      <label className="form__row">
        <span className="form__label">หมายเหตุ (ไม่บังคับ)</span>
        <input
          className="input"
          maxLength={200}
          value={item.note}
          onFocus={onFocus}
          onChange={(e) => onPatch({ note: e.target.value })}
        />
      </label>
    </div>
  );
}
