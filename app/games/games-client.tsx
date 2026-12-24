"use client";

import { useMemo, useState } from "react";
import { PhotoCard } from "@/components/landing";
import {
  GAME_LEVEL,
  NO_FILTER,
  allTags,
  matchGame,
  minutesLabel,
  playersLabel,
  type Game,
  type GameFilter,
} from "@/lib/game-format";

// ตัวกรองและการ์ดของหน้าบอร์ดเกม กรองในเบราว์เซอร์ เพราะรายการสั้นและโหลดมาครบแล้ว
const PLAYERS: [number, string][] = [
  [0, "ทุกจำนวน"],
  [1, "1"],
  [2, "2"],
  [3, "3"],
  [4, "4"],
  [5, "5"],
  [6, "6"],
  [7, "7 ขึ้นไป"],
];
const TIMES: [GameFilter["time"], string][] = [
  ["", "ทุกความยาว"],
  ["30", "ไม่เกิน 30 นาที"],
  ["60", "ไม่เกิน 1 ชม."],
  ["long", "นานกว่า 1 ชม."],
];

export function GamesClient({ games }: { games: Game[] }) {
  const [f, setF] = useState<GameFilter>(NO_FILTER);
  const tags = useMemo(() => allTags(games), [games]);
  const shown = useMemo(() => games.filter((g) => matchGame(g, f)), [games, f]);
  const filtered =
    f.players !== 0 || f.time !== "" || f.tag !== "" || f.q.trim() !== "";

  // กลุ่มปุ่มเลือกได้ทีละค่า ค่าที่เลือกอยู่บอกด้วย aria-pressed
  const group = <V extends string | number>(
    label: string,
    options: [V, string][],
    value: V,
    pick: (v: V) => void,
  ) => (
    <div className="pub-filter__group" role="group" aria-label={label}>
      <span className="pub-filter__label">{label}</span>
      <div className="pub-jump">
        {options.map(([v, text]) => (
          <button
            key={String(v)}
            type="button"
            className="pub-jump__btn"
            aria-pressed={value === v}
            onClick={() => pick(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <section className="pub-filter" aria-label="ตัวกรอง">
        {group("ผู้เล่น", PLAYERS, f.players, (players) =>
          setF({ ...f, players }),
        )}
        {group("เวลาเล่น", TIMES, f.time, (time) => setF({ ...f, time }))}
        {tags.length
          ? group(
              "แนวเกม",
              [["", "ทุกแนว"], ...tags.map((t): [string, string] => [t, t])],
              f.tag,
              (tag) => setF({ ...f, tag }),
            )
          : null}
        <label className="pub-filter__group">
          <span className="pub-filter__label">ค้นหา</span>
          <input
            className="pub-input pub-filter__q"
            type="search"
            value={f.q}
            placeholder="ชื่อเกม"
            onChange={(e) => setF({ ...f, q: e.target.value })}
          />
        </label>
      </section>

      <h2 className="visually-hidden">รายการเกม</h2>
      <p className="pub-filter__count" role="status">
        {filtered
          ? `พบ ${shown.length} จาก ${games.length} เกม`
          : `ทั้งหมด ${games.length} เกม`}
        {filtered ? (
          <button
            type="button"
            className="pub-filter__clear"
            onClick={() => setF(NO_FILTER)}
          >
            ล้างตัวกรอง
          </button>
        ) : null}
      </p>

      {shown.length ? (
        <ul className="pub-games">
          {shown.map((g) => (
            <li key={g.id}>
              <PhotoCard
                href={`/games/${g.id}`}
                tags={[playersLabel(g), minutesLabel(g.minutes)]}
                title={g.name}
                sub={[...g.tags, GAME_LEVEL[g.level]].join(" / ")}
                src={g.photo}
                hint="รูปกล่องเกม 1:1"
                shape="square"
                sizes="(min-width: 60rem) 18rem, (min-width: 30rem) 50vw, 100vw"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="pub-note">ไม่พบเกมที่ตรงกับตัวกรอง ลองลดเงื่อนไขลง</p>
      )}
    </>
  );
}
