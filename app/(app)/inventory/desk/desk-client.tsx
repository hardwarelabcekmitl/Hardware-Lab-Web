"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { LoanPhotos, borrowerName, itemLine } from "@/components/loan-bits";
import { Modal } from "@/components/modal";
import { PhotoPicker } from "@/components/photo-picker";
import { useRoster } from "@/components/roster";
import { CardHead } from "@/components/ui";
import type { Inventory } from "@/lib/inventory";
import {
  LOAN_STATUS,
  MAX_LOAN_PHOTOS,
  RETURN_STATE,
  availableQty,
  isOverdue,
  verbOf,
  type Loan,
} from "@/lib/inventory-format";
import {
  decideLoan,
  recordExternalLoan,
  renewLoan,
  returnLoan,
} from "../actions";

type Open =
  | { mode: "approve" | "reject" | "return"; loan: Loan }
  | { mode: "external" }
  | null;

export function DeskClient({
  inv,
  loans,
  when,
  me,
  projects,
}: {
  inv: Inventory;
  loans: Loan[];
  when: Record<string, string>; // วันที่แบบไทย จัดรูปจากเซิร์ฟเวอร์
  me: string | null;
  projects: { id: number; title: string }[];
}) {
  const router = useRouter();
  const { members } = useRoster();
  const [open, setOpen] = useState<Open>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const itemOf = (id: number) => inv.items.find((i) => i.id === id);
  const projectOf = (id: number | null) =>
    projects.find((p) => p.id === id)?.title;
  const nick = (slug: string | null) =>
    members.find((m) => m.id === slug)?.nick ?? "สมาชิก";
  const waiting = loans.filter((l) => l.status === "requested");
  // เกินกำหนดขึ้นก่อน แล้วเรียงตามวันกำหนดคืน
  const out = loans
    .filter((l) => l.status === "out")
    .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));
  const late = out.filter((l) => isOverdue(l, inv.now)).length;
  const past = loans
    .filter((l) => ["returned", "issued", "rejected"].includes(l.status))
    .slice(0, 20);

  const renew = (id: number) =>
    start(async () => {
      setError("");
      const res = await renewLoan(id).catch(() => ({
        error: "ยืมต่อไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) setError(res.error);
      else router.refresh();
    });

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>รายการยืมคืน</h1>
            <p className="lede">
              อนุมัติคำขอเมื่อส่งมอบอุปกรณ์ รับคืน และบันทึกการยืมของผู้ที่ไม่ใช่สมาชิก
              ถ่ายรูปสภาพอุปกรณ์ไว้ได้ทั้งตอนยืมและตอนคืน
            </p>
          </div>
        </div>
        <Link className="btn" href="/inventory">
          รายการอุปกรณ์
        </Link>
        <button
          className="btn btn--primary"
          type="button"
          disabled={Boolean(inv.error)}
          onClick={() => setOpen({ mode: "external" })}
        >
          <Icon name="plus" />
          บันทึกการยืมของผู้ที่ไม่ใช่สมาชิก
        </button>
      </section>

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card" aria-labelledby="desk-wait">
        <CardHead title="คำขอที่รออนุมัติ" id="desk-wait">
          {waiting.length ? (
            <span className="count">{waiting.length}</span>
          ) : null}
        </CardHead>
        {waiting.length ? (
          <ul className="loans">
            {waiting.map((l) => {
              const item = itemOf(l.itemId);
              const own = l.borrower === me;
              return (
                <li key={l.id} className="loan">
                  <span className="loan__main">
                    <span className="loan__title">
                      {borrowerName(l, members)} ขอ{verbOf(l.kind)}{" "}
                      {itemLine(item, l.qty)}
                    </span>
                    <span className="loan__meta">
                      {[
                        item?.location ? `ตำแหน่ง ${item.location}` : "",
                        projectOf(l.projectId)
                          ? `งาน ${projectOf(l.projectId)}`
                          : "",
                        l.purpose,
                      ]
                        .filter(Boolean)
                        .join(" / ") || `ขอเมื่อ ${when[l.requestedAt] ?? ""}`}
                    </span>
                  </span>
                  {own ? (
                    <span className="loan__meta">ต้องให้สมาชิกคนอื่นอนุมัติ</span>
                  ) : (
                    <span className="loan__acts">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setOpen({ mode: "reject", loan: l })}
                      >
                        ไม่อนุมัติ
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setOpen({ mode: "approve", loan: l })}
                      >
                        <Icon name="check" />
                        อนุมัติและส่งมอบ
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dash">ยังไม่มีคำขอที่รออนุมัติ คำขอใหม่จะแสดงที่นี่</p>
        )}
      </section>

      <section className="card" aria-labelledby="desk-out">
        <CardHead title="อุปกรณ์ที่กำลังถูกยืม" id="desk-out">
          {out.length ? <span className="count">{out.length}</span> : null}
          {late ? (
            <span className="chip chip--want">เกินกำหนด {late}</span>
          ) : null}
        </CardHead>
        {out.length ? (
          <ul className="loans">
            {out.map((l) => {
              const item = itemOf(l.itemId);
              const overdue = isOverdue(l, inv.now);
              const own = l.borrower === me;
              return (
                <li key={l.id} className="loan">
                  <span className="loan__main">
                    <span className="loan__title">
                      {borrowerName(l, members)} {itemLine(item, l.qty)}
                    </span>
                    <span
                      className={overdue ? "loan__meta is-late" : "loan__meta"}
                    >
                      {overdue ? "เกินกำหนดคืน" : "กำหนดคืน"}{" "}
                      {when[l.dueAt ?? ""] ?? ""}
                      {l.renewals ? ` ยืมต่อแล้ว ${l.renewals} ครั้ง` : ""}
                    </span>
                    {l.ext ? (
                      <span className="loan__meta">
                        รหัส {l.ext.studentId} ติดต่อ {l.ext.contact}
                        {l.ext.cardHeld ? " รับบัตรนักศึกษาไว้แล้ว" : ""}
                      </span>
                    ) : null}
                    {projectOf(l.projectId) || l.purpose ? (
                      <span className="loan__meta">
                        {[
                          projectOf(l.projectId)
                            ? `งาน ${projectOf(l.projectId)}`
                            : "",
                          l.purpose,
                        ]
                          .filter(Boolean)
                          .join(" / ")}
                      </span>
                    ) : null}
                    <LoanPhotos photos={l.outPhotos} label="สภาพตอนยืม" />
                  </span>
                  <span className="loan__acts">
                    {l.ext &&
                    !overdue &&
                    l.renewals < inv.settings.maxRenewals ? (
                      <button
                        type="button"
                        className="btn"
                        disabled={pending}
                        onClick={() => renew(l.id)}
                      >
                        ยืมต่อ {inv.settings.loanDays} วัน
                      </button>
                    ) : null}
                    {own ? (
                      <span className="loan__meta">ต้องให้สมาชิกคนอื่นรับคืน</span>
                    ) : (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setOpen({ mode: "return", loan: l })}
                      >
                        รับคืน
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dash">ตอนนี้ไม่มีอุปกรณ์ที่กำลังถูกยืม</p>
        )}
      </section>

      {past.length ? (
        <section className="card" aria-labelledby="desk-past">
          <CardHead title="รายการล่าสุด" id="desk-past" />
          <ul className="loans">
            {past.map((l) => (
              <li key={l.id} className="loan">
                <span className="loan__main">
                  <span className="loan__title">
                    {borrowerName(l, members)}{" "}
                    {itemLine(itemOf(l.itemId), l.qty)}
                  </span>
                  <span className="loan__meta">
                    {l.status === "returned"
                      ? `คืน ${l.returnQty ?? l.qty} จาก ${l.qty} เมื่อ ${when[l.returnedAt ?? ""] ?? ""} ${l.returnState ? RETURN_STATE[l.returnState] : ""} รับคืนโดย ${nick(l.receivedBy)}`
                      : `${LOAN_STATUS[l.status]} โดย ${nick(l.approvedBy)}`}
                    {l.returnNote || l.decisionNote
                      ? ` / ${l.returnNote || l.decisionNote}`
                      : ""}
                  </span>
                  <LoanPhotos photos={l.returnPhotos} label="สภาพตอนคืน" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {open?.mode === "external" ? (
        <ExternalForm
          inv={inv}
          projects={projects}
          onClose={() => setOpen(null)}
        />
      ) : open ? (
        <DecideForm
          mode={open.mode}
          loan={open.loan}
          title={`${borrowerName(open.loan, members)} ${itemLine(itemOf(open.loan.itemId), open.loan.qty)}`}
          unit={itemOf(open.loan.itemId)?.unit ?? ""}
          days={inv.settings.loanDays}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}

// อนุมัติและส่งมอบ ไม่ให้ยืม หรือรับคืน ของรายการเดียว
function DecideForm({
  mode,
  loan,
  title,
  unit,
  days,
  onClose,
}: {
  mode: "approve" | "reject" | "return";
  loan: Loan;
  title: string;
  unit: string;
  days: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [qty, setQty] = useState(String(loan.qty));
  const [damaged, setDamaged] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const short = mode === "return" && Number(qty) < loan.qty;
  const needNote = mode === "reject" || short || damaged;

  const send = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await (
        mode === "return"
          ? returnLoan({
              loanId: loan.id,
              qty: Number(qty),
              damaged,
              note,
              photos,
            })
          : decideLoan({
              loanId: loan.id,
              approve: mode === "approve",
              note,
              photos,
            })
      ).catch(() => ({ error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" }));
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      title={
        mode === "approve"
          ? "อนุมัติและส่งมอบ"
          : mode === "reject"
            ? "ไม่อนุมัติ"
            : "รับคืน"
      }
      id="desk-form"
      onClose={onClose}
      onSubmit={send}
      foot={
        <>
          <button className="btn" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={pending}
            data-state={pending ? "loading" : undefined}
          >
            {mode === "approve"
              ? "อนุมัติและส่งมอบ"
              : mode === "reject"
                ? "บันทึก"
                : "บันทึกรับคืน"}
          </button>
        </>
      }
    >
      <div className="form">
        <p>{title}</p>
        {mode === "return" ? (
          <>
            <label className="form__row">
              <span className="form__label">
                จำนวนที่ได้คืน (ยืมไป {loan.qty} {unit})
              </span>
              <input
                className="input input--num"
                type="number"
                inputMode="numeric"
                min={0}
                max={loan.qty}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={damaged}
                onChange={(e) => setDamaged(e.target.checked)}
              />
              อุปกรณ์ที่คืนมาชำรุด
            </label>
            {short ? (
              <p className="field__help">
                จำนวนที่ไม่ได้คืนจะถูกหักออกจากทะเบียน และรายการนี้จะแจ้งให้กรรมการทราบ
              </p>
            ) : null}
          </>
        ) : null}
        {mode !== "reject" ? (
          <div className="form__row">
            <span className="form__label">
              รูปสภาพอุปกรณ์{mode === "return" ? "ตอนคืน" : "ตอนส่งมอบ"} (ไม่บังคับ
              ไม่เกิน {MAX_LOAN_PHOTOS} รูป)
            </span>
            <PhotoPicker
              photos={photos}
              onChange={setPhotos}
              max={MAX_LOAN_PHOTOS}
              folder="loans"
              label="ถ่ายหรือเลือกรูป"
              onError={setError}
            />
          </div>
        ) : null}
        <label className="form__row">
          <span className="form__label">
            {mode === "reject"
              ? "เหตุผล"
              : needNote
                ? "บันทึก (เกิดอะไรขึ้นกับของ)"
                : "บันทึก (ไม่บังคับ)"}
          </span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={300}
            required={needNote}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {mode === "approve" && loan.kind === "borrow" ? (
          <p className="field__help">
            กำหนดคืนภายใน {days} วันนับจากตอนนี้ ผู้ยืมขอยืมต่อเองได้ก่อนถึงกำหนด
          </p>
        ) : null}
        {error ? (
          <p className="form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

// บันทึกการยืมหรือเบิกของผู้ที่ไม่ใช่สมาชิก ผู้บันทึกเป็นคนส่งมอบของ
function ExternalForm({
  inv,
  projects,
  onClose,
}: {
  inv: Inventory;
  projects: { id: number; title: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const choices = inv.items.filter(
    (i) =>
      i.status === "ok" &&
      i.outsidersOk &&
      !i.inRoomOnly &&
      availableQty(i, inv.holders) > 0,
  );
  const [itemId, setItemId] = useState("");
  const [qty, setQty] = useState("1");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [contact, setContact] = useState("");
  const [cardHeld, setCardHeld] = useState(false);
  const [project, setProject] = useState("");
  const [purpose, setPurpose] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const item = choices.find((i) => String(i.id) === itemId);
  const free = item ? availableQty(item, inv.holders) : 1;

  const send = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await recordExternalLoan({
        itemId: Number(itemId),
        qty: Number(qty),
        name,
        studentId,
        contact,
        cardHeld,
        projectId: project ? Number(project) : null,
        purpose,
        photos,
      }).catch(() => ({ error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" }));
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      title="บันทึกการยืมของผู้ที่ไม่ใช่สมาชิก"
      id="desk-ext"
      wide
      onClose={onClose}
      onSubmit={send}
      foot={
        <>
          <button className="btn" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={pending}
            data-state={pending ? "loading" : undefined}
          >
            บันทึกและส่งมอบ
          </button>
        </>
      }
    >
      <div className="form">
        <label className="form__row">
          <span className="form__label">อุปกรณ์</span>
          <span className="pick">
            <select
              className="select"
              required
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
            >
              <option value="">เลือกอุปกรณ์</option>
              {choices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.code ? `${i.code} ` : ""}
                  {i.name} ({verbOf(i.kind)}ได้ {availableQty(i, inv.holders)}{" "}
                  {i.unit})
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </span>
          <span className="field__help">
            แสดงเฉพาะอุปกรณ์ที่ให้ผู้ที่ไม่ใช่สมาชิกยืมได้และยังมีจำนวนคงเหลือ
          </span>
        </label>
        <label className="form__row">
          <span className="form__label">
            จำนวน{item ? ` (ไม่เกิน ${free} ${item.unit})` : ""}
          </span>
          <input
            className="input input--num"
            type="number"
            inputMode="numeric"
            min={1}
            max={free}
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
        <label className="form__row">
          <span className="form__label">ชื่อผู้ยืม</span>
          <input
            className="input"
            required
            minLength={2}
            maxLength={80}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="form__row">
          <span className="form__label">รหัสนักศึกษา (8 หลัก)</span>
          <input
            className="input input--num"
            required
            inputMode="numeric"
            pattern="[0-9]{8}"
            maxLength={8}
            autoComplete="off"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value.replace(/\D/g, ""))}
          />
        </label>
        <label className="form__row">
          <span className="form__label">ช่องทางติดต่อ (เบอร์โทร หรือ LINE)</span>
          <input
            className="input"
            required
            minLength={3}
            maxLength={120}
            autoComplete="off"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={cardHeld}
            onChange={(e) => setCardHeld(e.target.checked)}
          />
          รับบัตรนักศึกษาไว้เป็นประกันแล้ว
        </label>
        <p className="field__help">
          การยืมต้องรับบัตรนักศึกษาไว้ก่อนส่งมอบ การเบิกวัสดุสิ้นเปลืองไม่ต้องใช้บัตร
          ข้อมูลของผู้ยืมเห็นได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503 และกรรมการ
        </p>
        <label className="form__row">
          <span className="form__label">ใช้กับงานของแล็บ (ไม่บังคับ)</span>
          <span className="pick">
            <select
              className="select"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">ไม่ได้ผูกกับงาน</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </span>
        </label>
        <label className="form__row">
          <span className="form__label">วัตถุประสงค์ (ไม่บังคับ)</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={300}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
        </label>
        <div className="form__row">
          <span className="form__label">
            รูปสภาพอุปกรณ์ตอนส่งมอบ (ไม่บังคับ ไม่เกิน {MAX_LOAN_PHOTOS} รูป)
          </span>
          <PhotoPicker
            photos={photos}
            onChange={setPhotos}
            max={MAX_LOAN_PHOTOS}
            folder="loans"
            label="ถ่ายหรือเลือกรูป"
            onError={setError}
          />
        </div>
        {error ? (
          <p className="form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
