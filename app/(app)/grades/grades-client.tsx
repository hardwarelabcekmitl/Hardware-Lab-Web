"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import {
  GRADES,
  courseByCode,
  courseName,
  titleCase,
  type Grade,
} from "@/lib/courses";
import { readTranscript, type TranscriptRow } from "@/lib/transcript";
import { deleteGrade, saveGrades } from "./actions";

type Row = TranscriptRow & { keep: boolean };
type Saved = { code: string; grade: Grade; name: string | null };
type Status = { kind: "error" | "ok"; text: string } | null;

// ชื่อที่แสดง: วิชาในเล่มหลักสูตรใช้ชื่อไทยจากเล่ม วิชานอกเล่ม (เช่น วิชาเลือกเสรี) ใช้ชื่ออังกฤษตามที่พิมพ์บน transcript
function CourseName({ code, name }: { code: string; name?: string | null }) {
  const c = courseByCode(code);
  if (c) return <span className="grade-row__name">{courseName(c)}</span>;
  return (
    <span className="grade-row__name">
      {name ? titleCase(name) : "ไม่อยู่ในหลักสูตรของภาค"}
      <span className="chip grade-row__tag">นอกหลักสูตรภาค</span>
    </span>
  );
}

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  return status.kind === "error" ? (
    <p className="form__error" role="alert">
      {status.text}
    </p>
  ) : (
    <p className="form__ok" role="status">
      {status.text}
    </p>
  );
}

// ขั้นตอน: เลือกไฟล์ transcript (PDF) แล้วเว็บอ่านในเครื่อง ตรวจและแก้ในตาราง แล้วกดบันทึก
// ไฟล์ไม่ถูกส่งขึ้นเซิร์ฟเวอร์ เก็บแค่รหัสวิชา ชื่อวิชา และเกรด เห็นได้เฉพาะเจ้าตัวกับกรรมการ
// ข้อความผิดพลาดแสดงติดกับปุ่มที่กด เพราะตารางยาว ถ้าแสดงไว้บนสุดจะไม่มีใครเห็น
export function GradesClient({ saved }: { saved: Saved[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [reading, setReading] = useState(false);
  const [top, setTop] = useState<Status>(null);
  const [review, setReview] = useState<Status>(null);
  const [list, setList] = useState<Status>(null);
  const [pending, start] = useTransition();
  const [manualCode, setManualCode] = useState("");
  const [manualGrade, setManualGrade] = useState<string>("A");

  const pick = async (file?: File) => {
    if (!file) return;
    setTop(null);
    setReview(null);
    setReading(true);
    try {
      const found = await readTranscript(file);
      if (!found.length)
        setTop({
          kind: "error",
          text: "อ่านไม่เจอรหัสวิชาในไฟล์นี้ ไฟล์อาจเป็นภาพสแกน ลองใส่เกรดเองด้านล่าง",
        });
      setRows(found.length ? found.map((r) => ({ ...r, keep: true })) : null);
    } catch {
      setTop({
        kind: "error",
        text: "เปิดไฟล์นี้ไม่ได้ ต้องเป็นไฟล์ PDF ของ transcript",
      });
    } finally {
      setReading(false);
      if (input.current) input.current.value = "";
    }
  };

  const save = (
    items: { code: string; grade: string; name?: string }[],
    where: "review" | "list",
  ) =>
    start(async () => {
      const set = where === "review" ? setReview : setList;
      set(null);
      const res = await saveGrades(items);
      if (res.error) return set({ kind: "error", text: res.error });
      setRows(null);
      setList({ kind: "ok", text: `บันทึกแล้ว ${res.saved} วิชา` });
      router.refresh();
    });

  const edit = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs && rs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const keep = rows?.filter((r) => r.keep) ?? [];

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>เกรดของฉัน</h1>
            <p className="lede">
              นำเข้าเกรดจาก transcript เพื่อให้กรรมการรู้ว่าใครถนัดวิชาไหน
              ใช้จับคู่คนสอนกับคนอยากเรียน
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => input.current?.click()}
          disabled={reading}
          data-state={reading ? "loading" : undefined}
        >
          <Icon name="upload" />
          {reading ? "กำลังอ่านไฟล์" : "เลือกไฟล์ transcript (PDF)"}
        </button>
        <input
          ref={input}
          className="visually-hidden"
          type="file"
          accept="application/pdf"
          tabIndex={-1}
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </section>

      <section className="card">
        <ul className="privacy-points">
          <li>
            <Icon name="check" className="icon--sm" />
            ไฟล์ถูกอ่านในเครื่องของคุณ ไม่ถูกส่งขึ้นเว็บ
          </li>
          <li>
            <Icon name="check" className="icon--sm" />
            เก็บแค่รหัสวิชา ชื่อวิชา และเกรด ไม่เก็บเกรดเฉลี่ยหรือข้อมูลอื่น
          </li>
          <li>
            <Icon name="check" className="icon--sm" />
            เห็นได้เฉพาะคุณกับกรรมการแล็บ ลบเองได้ทุกเมื่อ
          </li>
        </ul>
        <StatusLine status={top} />
      </section>

      {rows ? (
        <section className="card" aria-labelledby="check-title">
          <CardHead title="ตรวจก่อนบันทึก" id="check-title">
            <span className="count">{keep.length}</span>
          </CardHead>
          <p className="hint">
            เว็บอ่านได้ {rows.length} วิชา ตรวจว่าเกรดตรงกับ transcript แก้ได้ในตาราง
            เอาติ๊กออกถ้าไม่อยากบันทึกวิชานั้น
          </p>
          <ul className="grade-rows">
            {rows.map((r, i) => (
              <li
                key={r.code}
                className={r.keep ? "grade-row" : "grade-row is-off"}
              >
                <label className="check">
                  <input
                    type="checkbox"
                    checked={r.keep}
                    onChange={(e) => edit(i, { keep: e.target.checked })}
                  />
                  <span className="grade-row__code">{r.code}</span>
                </label>
                <CourseName code={r.code} name={r.name} />
                <label className="pick grade-row__pick">
                  <span className="visually-hidden">เกรดวิชา {r.code}</span>
                  <select
                    className="select"
                    value={r.grade}
                    onChange={(e) => edit(i, { grade: e.target.value })}
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </label>
              </li>
            ))}
          </ul>
          <StatusLine status={review} />
          <div className="form__end">
            <button type="button" className="btn" onClick={() => setRows(null)}>
              ยกเลิก
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={pending || !keep.length}
              onClick={() => save(keep, "review")}
              data-state={pending ? "loading" : undefined}
            >
              บันทึก {keep.length} วิชา
            </button>
          </div>
        </section>
      ) : null}

      <section className="card" aria-labelledby="saved-title">
        <CardHead title="เกรดที่บันทึกไว้" id="saved-title">
          <span className="count">{saved.length}</span>
        </CardHead>
        {saved.length ? (
          <ul className="grade-rows">
            {saved.map((g) => (
              <li key={g.code} className="grade-row">
                {courseByCode(g.code) ? (
                  <Link className="grade-row__code" href={`/courses/${g.code}`}>
                    {g.code}
                  </Link>
                ) : (
                  <span className="grade-row__code">{g.code}</span>
                )}
                <CourseName code={g.code} name={g.name} />
                <span className="chip chip--grade">{g.grade}</span>
                <button
                  type="button"
                  className="note__del"
                  aria-label={`ลบเกรดวิชา ${g.code}`}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      setList(null);
                      const res = await deleteGrade(g.code);
                      if (res.error)
                        setList({ kind: "error", text: res.error });
                      else router.refresh();
                    })
                  }
                >
                  <Icon name="x" className="icon--sm" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dash">ยังไม่ได้บันทึกเกรด</p>
        )}

        <form
          className="grade-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^\d{8}$/.test(manualCode))
              return setList({
                kind: "error",
                text: "รหัสวิชาต้องเป็นตัวเลข 8 หลัก",
              });
            save([{ code: manualCode, grade: manualGrade }], "list");
            setManualCode("");
          }}
        >
          <span className="form__label">ใส่เกรดเอง</span>
          <input
            className="input grade-add__code"
            inputMode="numeric"
            placeholder="รหัสวิชา 8 หลัก"
            value={manualCode}
            onChange={(e) =>
              setManualCode(e.target.value.replace(/\D/g, "").slice(0, 8))
            }
            aria-label="รหัสวิชา"
          />
          <label className="pick">
            <span className="visually-hidden">เกรด</span>
            <select
              className="select"
              value={manualGrade}
              onChange={(e) => setManualGrade(e.target.value)}
            >
              {GRADES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
          <button type="submit" className="btn" disabled={pending}>
            เพิ่ม
          </button>
        </form>
        <StatusLine status={list} />
      </section>
    </div>
  );
}
