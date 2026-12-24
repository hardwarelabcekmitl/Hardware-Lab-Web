"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { LoanPhotos } from "@/components/loan-bits";
import { PhotoPicker } from "@/components/photo-picker";
import { useRoster } from "@/components/roster";
import { Thai } from "@/components/thai";
import { CardHead } from "@/components/ui";
import {
  REPORT_KIND,
  REPORT_LIMIT,
  REPORT_STATUS,
  REPORT_STATUS_ORDER,
  type Report,
  type ReportKind,
  type ReportStatus,
} from "@/lib/report-format";
import { dateParts } from "@/lib/thai-date";
import { createReport, deleteReport, updateReport } from "./actions";

const KINDS: ReportKind[] = ["bug", "idea"];
const HELP: Record<ReportStatus, string> = {
  open: "ส่งแล้ว รอกรรมการเปิดดู",
  doing: "กรรมการรับเรื่องแล้ว กำลังแก้",
  done: "แก้เสร็จแล้ว ถ้ายังพบอีก แจ้งใหม่ได้",
  wontfix: "กรรมการดูแล้ว ตัดสินใจไม่แก้ เหตุผลอยู่ในคำตอบ",
};

export function ReportClient({
  items,
  meId,
  committee,
  from,
  dbError,
}: {
  items: Report[];
  meId: string | null;
  committee: boolean;
  from: string;
  dbError?: string;
}) {
  const router = useRouter();
  const { members } = useRoster();
  const [kind, setKind] = useState<ReportKind>("bug");
  const [page, setPage] = useState(from);
  const [detail, setDetail] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();
  const nick = (id: string | null) =>
    members.find((m) => m.id === id)?.nick ?? "สมาชิกที่ออกแล้ว";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setDone("");
    if (detail.trim().length < REPORT_LIMIT.detailMin)
      return setError("เล่าสิ่งที่เกิดขึ้นอีกสักนิด");
    start(async () => {
      const res = await createReport({
        kind,
        page: page.trim(),
        detail,
        photos,
        // ชนิดเบราว์เซอร์และขนาดจอ ช่วยให้คนแก้ลองซ้ำได้ตรงเครื่อง
        agent: `${navigator.userAgent} | จอ ${window.innerWidth}x${window.innerHeight}`,
      }).catch(() => ({ error: "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง" }));
      if (res.error) return setError(res.error);
      setDetail("");
      setPhotos([]);
      setPage("");
      setDone("ส่งแล้ว ขอบคุณที่แจ้ง ดูความคืบหน้าได้ในรายการด้านล่าง");
      router.refresh();
    });
  };

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>แจ้งปัญหา</h1>
            <p className="lede">
              <Thai>
                พบหน้าที่ใช้ไม่ได้ ข้อมูลผิด หรืออยากให้เว็บทำอะไรเพิ่ม แจ้งที่นี่
                ทุกคนเห็นรายการนี้ จึงรู้ได้ว่าเรื่องไหนมีคนแจ้งแล้ว
              </Thai>
            </p>
          </div>
        </div>
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}

      <section className="card" aria-labelledby="rep-new">
        <CardHead title="แจ้งเรื่องใหม่" id="rep-new" />
        <form className="form" onSubmit={submit}>
          <div className="form__row">
            <span className="form__label" id="rep-kind">
              เรื่องที่แจ้ง
            </span>
            <div className="seg" role="radiogroup" aria-labelledby="rep-kind">
              {KINDS.map((k) => (
                <label key={k} className="seg__opt">
                  <input
                    type="radio"
                    name="kind"
                    value={k}
                    checked={kind === k}
                    onChange={() => setKind(k)}
                  />
                  <span>{REPORT_KIND[k]}</span>
                </label>
              ))}
            </div>
          </div>
          <label className="form__row">
            <span className="form__label">
              {kind === "bug" ? "เกิดอะไรขึ้น" : "อยากให้เว็บทำอะไร"}
            </span>
            <textarea
              className="textarea"
              rows={4}
              required
              maxLength={REPORT_LIMIT.detail}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
            />
            <span className="field__help">
              {kind === "bug"
                ? "บอกว่ากดอะไร แล้วเห็นอะไร และคิดว่าควรเป็นอย่างไร"
                : "บอกว่าจะใช้ทำอะไร และตอนนี้ทำเรื่องนี้อย่างไรอยู่"}
            </span>
          </label>
          {kind === "bug" ? (
            <label className="form__row">
              <span className="form__label">หน้าที่พบ (ไม่บังคับ)</span>
              <input
                className="input"
                maxLength={REPORT_LIMIT.page}
                placeholder="เช่น /inventory"
                value={page}
                onChange={(e) => setPage(e.target.value)}
              />
            </label>
          ) : null}
          <div className="form__row">
            <span className="form__label">รูปหน้าจอ (ไม่บังคับ)</span>
            <PhotoPicker
              photos={photos}
              onChange={setPhotos}
              max={REPORT_LIMIT.photos}
              folder="reports"
              label="แนบรูปหน้าจอ"
              onError={setError}
            />
            <span className="field__help">
              สมาชิกทุกคนเห็นรูปที่แนบ อย่าแนบรูปที่มีข้อมูลส่วนตัว
              เว็บจะแนบชนิดเบราว์เซอร์และขนาดจอให้กรรมการเห็นด้วย เพื่อใช้หาสาเหตุ
            </span>
          </div>
          {error ? (
            <p className="form__error" role="alert">
              {error}
            </p>
          ) : null}
          {done ? (
            <p className="form__ok" role="status">
              {done}
            </p>
          ) : null}
          <div className="rep__acts">
            <button
              className="btn btn--primary"
              type="submit"
              disabled={pending || Boolean(dbError)}
              data-state={pending ? "loading" : undefined}
            >
              <Icon name="send" />
              ส่ง
            </button>
          </div>
        </form>
      </section>

      {REPORT_STATUS_ORDER.map((status) => {
        const list = items.filter((r) => r.status === status);
        if (!list.length && status !== "open") return null;
        return (
          <section key={status} className="card" aria-labelledby={`rep-${status}`}>
            <CardHead title={REPORT_STATUS[status]} id={`rep-${status}`}>
              <span className="count">{list.length}</span>
            </CardHead>
            <p className="feat__help">{HELP[status]}</p>
            {list.length ? (
              <ul className="loans">
                {list.map((r) => (
                  <ReportRow
                    key={r.id}
                    report={r}
                    nick={nick(r.by)}
                    mine={Boolean(meId) && r.by === meId}
                    committee={committee}
                  />
                ))}
              </ul>
            ) : (
              <p className="hint">ยังไม่มีเรื่องที่รอตรวจ</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ReportRow({
  report: r,
  nick,
  mine,
  committee,
}: {
  report: Report;
  nick: string;
  mine: boolean;
  committee: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ReportStatus>(r.status);
  const [reply, setReply] = useState(r.reply);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  const run = (what: string, fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const res = await fn().catch(() => ({
        error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
      }));
      if (res.error) return setError(res.error);
      router.refresh();
    });

  return (
    <li className="loan rep">
      <span className="loan__main">
        <span className="loan__title rep__detail">{r.detail}</span>
        <span className="loan__meta">
          {REPORT_KIND[r.kind]} แจ้งโดย {nick} เมื่อ {dateParts(r.createdAt).short}
          {r.page ? (
            <>
              {" "}
              ที่หน้า <Link href={r.page}>{r.page}</Link>
            </>
          ) : null}
        </span>
        <LoanPhotos photos={r.photos} label="รูปหน้าจอที่แนบ" />
        {r.reply ? (
          <span className="rep__reply">
            <strong>กรรมการตอบ:</strong> {r.reply}
          </span>
        ) : null}
        {committee && r.agent ? (
          <span className="loan__meta rep__agent">{r.agent}</span>
        ) : null}
        {committee ? (
          <details className="rep__manage">
            <summary>ตอบและเปลี่ยนสถานะ</summary>
            <div className="form">
              <label className="form__row">
                <span className="form__label">สถานะ</span>
                <span className="pick">
                  <select
                    className="select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReportStatus)}
                  >
                    {REPORT_STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {REPORT_STATUS[s]}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </span>
              </label>
              <label className="form__row">
                <span className="form__label">คำตอบถึงผู้แจ้ง (ไม่บังคับ)</span>
                <textarea
                  className="textarea"
                  rows={2}
                  maxLength={REPORT_LIMIT.reply}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
              </label>
              <div className="rep__acts">
                <button
                  className="btn btn--soft"
                  type="button"
                  disabled={pending}
                  data-state={pending ? "loading" : undefined}
                  onClick={() => run("บันทึก", () => updateReport(r.id, { status, reply }))}
                >
                  บันทึก
                </button>
              </div>
            </div>
          </details>
        ) : null}
        {error ? (
          <span className="form__error" role="alert">
            {error}
          </span>
        ) : null}
      </span>
      {(mine && r.status === "open") || committee ? (
        <span className="loan__acts">
          {asking ? (
            <>
              <button
                className="btn"
                type="button"
                onClick={() => setAsking(false)}
              >
                ยกเลิก
              </button>
              <button
                className="btn btn--danger"
                type="button"
                disabled={pending}
                data-state={pending ? "loading" : undefined}
                onClick={() => run("ลบ", () => deleteReport(r.id))}
              >
                ลบถาวร
              </button>
            </>
          ) : (
            <button
              className="btn btn--danger-quiet"
              type="button"
              onClick={() => setAsking(true)}
            >
              {mine && !committee ? "ถอนเรื่องนี้" : "ลบ"}
            </button>
          )}
        </span>
      ) : null}
    </li>
  );
}
