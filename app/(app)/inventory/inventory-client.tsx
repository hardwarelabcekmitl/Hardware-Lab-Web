"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { useRoster } from "@/components/roster";
import { CardHead } from "@/components/ui";
import type { Inventory } from "@/lib/inventory";
import {
  LOAN_STATUS,
  availableQty,
  isOverdue,
  outQty,
  verbOf,
  type InvItem,
  type Loan,
} from "@/lib/inventory-format";
import { cancelLoan, renewLoan, requestLoan } from "./actions";

type KindFilter = "all" | "tool" | "consumable";

export function InventoryClient({
  inv,
  mine,
  due,
  canDesk,
  committee,
  blocked,
  waiting,
  projects,
  dbError,
}: {
  inv: Inventory;
  mine: Loan[]; // รายการของฉันที่รออนุมัติหรือกำลังยืม
  due: Record<string, string>; // วันกำหนดคืนแบบไทย จัดรูปจากเซิร์ฟเวอร์
  canDesk: boolean; // มีสิทธิ์เข้าห้อง 503
  committee: boolean;
  blocked: boolean; // ถูกระงับสิทธิ์ยืม
  waiting: number; // คำขอของคนอื่นที่รออนุมัติ
  projects: { id: number; title: string }[];
  dbError?: string;
}) {
  const router = useRouter();
  const { members } = useRoster();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const [place, setPlace] = useState("");
  const [asking, setAsking] = useState<InvItem | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const items = useMemo(
    () => inv.items.filter((i) => i.status !== "retired"),
    [inv.items],
  );
  const placeName = (code: string | null) => {
    if (!code) return "";
    const l = inv.locations.find((x) => x.code === code);
    const parent = l?.parent
      ? inv.locations.find((x) => x.code === l.parent)
      : undefined;
    return [parent?.name, l?.name].filter(Boolean).join(" ");
  };
  const shown = useMemo(() => {
    const text = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (kind === "all" || i.kind === kind) &&
        (!place ||
          i.location === place ||
          i.location?.startsWith(`${place}-`)) &&
        (!text ||
          [i.name, i.code ?? "", i.category, i.location ?? ""].some((x) =>
            x.toLowerCase().includes(text),
          )),
    );
  }, [items, q, kind, place]);
  const itemOf = (id: number) => inv.items.find((i) => i.id === id);
  const run = (what: string, fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const res = await fn().catch(() => ({
        error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
      }));
      if (res.error) setError(res.error);
      else router.refresh();
    });

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>อุปกรณ์ห้อง 503</h1>
            <p className="lede">
              ค้นหาอุปกรณ์ ดูตำแหน่งจัดเก็บ จำนวนคงเหลือ และขอยืมหรือขอเบิก
              ทุกคำขอต้องมีสมาชิกอีกคนอนุมัติตอนรับอุปกรณ์
            </p>
          </div>
        </div>
        <Link className="btn" href="/inventory/room">
          <Icon name="pin" />
          ผังห้อง
        </Link>
        {committee ? (
          <Link className="btn" href="/manage/inventory">
            <Icon name="pencil" />
            จัดการทะเบียน
          </Link>
        ) : null}
        {canDesk ? (
          <Link className="btn btn--primary" href="/inventory/desk">
            <Icon name="check" />
            รายการยืมคืน
            {waiting ? <span className="count">{waiting}</span> : null}
          </Link>
        ) : null}
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}
      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
      {blocked ? (
        <p className="form__error" role="status">
          บัญชีนี้ถูกระงับสิทธิ์ยืมอุปกรณ์ ติดต่อกรรมการแล็บ
        </p>
      ) : null}

      {mine.length ? (
        <section className="card" aria-labelledby="inv-mine">
          <CardHead title="รายการยืมของฉัน" id="inv-mine">
            <span className="count">{mine.length}</span>
          </CardHead>
          <ul className="loans">
            {mine.map((l) => {
              const item = itemOf(l.itemId);
              const late = isOverdue(l, inv.now);
              return (
                <li key={l.id} className="loan">
                  <span className="loan__main">
                    <span className="loan__title">
                      {item?.name ?? "อุปกรณ์ที่ถูกลบ"} {l.qty} {item?.unit}
                    </span>
                    <span
                      className={late ? "loan__meta is-late" : "loan__meta"}
                    >
                      {l.status === "requested"
                        ? `${LOAN_STATUS.requested} นำอุปกรณ์ไปให้สมาชิกที่มีสิทธิ์เข้าห้อง 503 อนุมัติ`
                        : late
                          ? `เกินกำหนดคืน ${due[l.dueAt ?? ""] ?? ""} นำมาคืนที่ห้อง 503`
                          : `กำหนดคืน ${due[l.dueAt ?? ""] ?? ""}`}
                    </span>
                  </span>
                  {l.status === "requested" ? (
                    <button
                      type="button"
                      className="btn"
                      disabled={pending}
                      onClick={() => run("ยกเลิกคำขอ", () => cancelLoan(l.id))}
                    >
                      ยกเลิกคำขอ
                    </button>
                  ) : !late && l.renewals < inv.settings.maxRenewals ? (
                    <button
                      type="button"
                      className="btn"
                      disabled={pending}
                      onClick={() => run("ยืมต่อ", () => renewLoan(l.id))}
                    >
                      ยืมต่อ {inv.settings.loanDays} วัน
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {items.length === 0 && !dbError ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีรายการอุปกรณ์</h3>
            <p>
              ทะเบียนจะมาจากการนับของวันจัดห้อง 503
              กรรมการนำเข้าไฟล์ทะเบียนได้ที่หน้าจัดการทะเบียน
            </p>
          </div>
        </section>
      ) : (
        <section className="card" aria-labelledby="inv-list">
          <CardHead title="รายการอุปกรณ์" id="inv-list">
            <span className="count">{shown.length}</span>
          </CardHead>
          <div className="filterbar">
            <label className="searchbox">
              <Icon name="search" />
              <input
                type="search"
                value={q}
                placeholder="ค้นชื่อ รหัส หมวด หรือตำแหน่ง"
                aria-label="ค้นอุปกรณ์"
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <label className="pick">
              <span className="visually-hidden">ตำแหน่ง</span>
              <select
                className="select"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
              >
                <option value="">ทุกตำแหน่ง</option>
                {inv.locations.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.code} {l.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </label>
            <div className="seg" role="radiogroup" aria-label="ชนิด">
              {(
                [
                  ["all", "ทั้งหมด"],
                  ["tool", "ยืม"],
                  ["consumable", "เบิก"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="seg__opt">
                  <input
                    type="radio"
                    name="inv-kind"
                    checked={kind === value}
                    onChange={() => setKind(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          {shown.length ? (
            <ul className="inv-list">
              {shown.map((i) => {
                const free = availableQty(i, inv.holders);
                const out = outQty(inv.holders, i.id);
                const holders = inv.holders.filter((h) => h.itemId === i.id);
                const verb = verbOf(i.kind);
                return (
                  <li key={i.id} className="inv">
                    <span className="inv__main">
                      <span className="inv__name">{i.name}</span>
                      <span className="inv__meta">
                        {i.code ? (
                          <span className="inv__code">{i.code}</span>
                        ) : null}
                        {i.location ? (
                          <Link
                            className="inv__loc"
                            href={`/inventory/room?loc=${encodeURIComponent(i.location)}`}
                            title="ดูตำแหน่งนี้ในผังห้อง"
                          >
                            <Icon name="pin" className="icon--sm" />
                            {i.location} {placeName(i.location)}
                          </Link>
                        ) : (
                          <span>ยังไม่ระบุตำแหน่ง</span>
                        )}
                        {i.category ? <span>{i.category}</span> : null}
                      </span>
                      {holders.length ? (
                        <span className="inv__held">
                          ผู้ยืม{" "}
                          {holders
                            .map(
                              (h) =>
                                `${h.external ? "ผู้ที่ไม่ใช่สมาชิก" : (members.find((m) => m.id === h.borrower)?.nick ?? "สมาชิก")} ${h.qty} ${i.unit}${h.dueAt ? ` กำหนดคืน ${due[h.dueAt] ?? ""}` : ""}`,
                            )
                            .join(", ")}
                        </span>
                      ) : null}
                      {i.note ? (
                        <span className="inv__held">{i.note}</span>
                      ) : null}
                    </span>
                    <span className="inv__end">
                      <span className={free ? "inv__qty" : "inv__qty is-none"}>
                        {i.status === "repair"
                          ? "ส่งซ่อม"
                          : i.kind === "tool"
                            ? `พร้อมยืม ${free} จาก ${i.qty} ${i.unit}`
                            : `คงเหลือ ${free} ${i.unit}`}
                        {out && i.kind === "tool" && i.status === "ok" ? (
                          <span className="visually-hidden"> ถูกยืมอยู่ {out}</span>
                        ) : null}
                      </span>
                      {i.inRoomOnly ? (
                        <span className="chip">ใช้ในห้องเท่านั้น</span>
                      ) : i.status === "ok" && free > 0 && !blocked ? (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setAsking(i)}
                        >
                          ขอ{verb}
                        </button>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="dash">ไม่พบอุปกรณ์ที่ตรงกับตัวกรอง</p>
          )}
        </section>
      )}

      {asking ? (
        <RequestForm
          item={asking}
          free={availableQty(asking, inv.holders)}
          days={inv.settings.loanDays}
          projects={projects}
          onClose={() => setAsking(null)}
        />
      ) : null}
    </div>
  );
}

// ขอยืมหรือขอเบิกอุปกรณ์หนึ่งรายการ
function RequestForm({
  item,
  free,
  days,
  projects,
  onClose,
}: {
  item: InvItem;
  free: number;
  days: number;
  projects: { id: number; title: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [qty, setQty] = useState("1");
  const [project, setProject] = useState("");
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const verb = verbOf(item.kind);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await requestLoan({
        itemId: item.id,
        qty: Number(qty),
        projectId: project ? Number(project) : null,
        purpose,
      }).catch(() => ({ error: "ส่งคำขอไม่สำเร็จ ลองใหม่อีกครั้ง" }));
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      title={`ขอ${verb} ${item.name}`}
      id="loan-ask"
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
            ส่งคำขอ
          </button>
        </>
      }
    >
      <div className="form">
        <label className="form__row">
          <span className="form__label">
            จำนวน ({verb}ได้ไม่เกิน {free} {item.unit})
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
        <p className="field__help">
          {item.kind === "tool"
            ? `ส่งคำขอแล้วนำอุปกรณ์ไปให้สมาชิกที่มีสิทธิ์เข้าห้อง 503 อนุมัติ กำหนดคืนภายใน ${days} วันนับจากวันที่อนุมัติ`
            : "ส่งคำขอแล้วให้สมาชิกที่มีสิทธิ์เข้าห้อง 503 อนุมัติ วัสดุสิ้นเปลืองไม่ต้องคืน"}
        </p>
        {error ? (
          <p className="form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
