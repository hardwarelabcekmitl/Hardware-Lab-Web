"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { CardHead } from "@/components/ui";
import type { Inventory } from "@/lib/inventory";
import {
  CSV_TEMPLATE,
  ITEM_KIND,
  ITEM_STATUS,
  LOAN_LIMITS,
  outQty,
  parseCsv,
  rowsToItems,
  type ImportRow,
  type InvItem,
  type InvLocation,
  type ItemKind,
  type ItemStatus,
} from "@/lib/inventory-format";
import {
  deleteItem,
  deleteLocation,
  importItems,
  saveItem,
  saveLoanSettings,
  saveLocation,
} from "./actions";

type Result = { error?: string; count?: number };

export function InventoryAdminClient({
  inv,
  dbError,
}: {
  inv: Inventory;
  dbError?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<InvItem | "new" | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();

  const list = useMemo(() => {
    const text = q.trim().toLowerCase();
    return inv.items.filter(
      (i) =>
        !text ||
        [i.name, i.code ?? "", i.category, i.location ?? ""].some((x) =>
          x.toLowerCase().includes(text),
        ),
    );
  }, [inv.items, q]);

  // เรียก action แล้วแสดงผลในแถบข้อความของหน้า
  const run = (
    fn: () => Promise<Result>,
    ok: string | ((r: Result) => string),
  ) =>
    start(async () => {
      setError("");
      setDone("");
      const res = await fn().catch((): Result => ({
        error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      setDone(typeof ok === "string" ? ok : ok(res));
      router.refresh();
    });

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ทะเบียนอุปกรณ์</h1>
            <p className="lede">
              รายการอุปกรณ์ในห้อง 503 ตำแหน่งจัดเก็บ และเงื่อนไขการยืม
              สมาชิกเห็นทะเบียนนี้ที่หน้าอุปกรณ์ การอนุมัติและรับคืนทำที่หน้า{" "}
              <Link href="/inventory/desk">รายการยืมคืน</Link>
            </p>
          </div>
        </div>
        <Link className="btn" href="/inventory">
          ดูหน้าอุปกรณ์
        </Link>
        <button
          className="btn btn--primary"
          type="button"
          disabled={Boolean(dbError)}
          onClick={() => setEditing("new")}
        >
          <Icon name="plus" />
          เพิ่มอุปกรณ์
        </button>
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
      {done ? (
        <p className="form__ok" role="status">
          {done}
        </p>
      ) : null}

      <section className="card" aria-labelledby="ia-list">
        <CardHead title="รายการ" id="ia-list">
          <span className="count">{list.length}</span>
        </CardHead>
        {inv.items.length ? (
          <>
            <div className="filterbar">
              <label className="searchbox">
                <Icon name="search" />
                <span className="visually-hidden">ค้นหาอุปกรณ์</span>
                <input
                  type="search"
                  placeholder="ชื่อ รหัส หมวด หรือตำแหน่ง"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>
            </div>
            {list.length ? (
              <ul className="adm-list">
                {list.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      className="adm-row"
                      onClick={() => setEditing(i)}
                    >
                      <span className="adm-row__main">
                        <span className="adm-row__name">
                          {i.name}
                          {i.status !== "ok" ? (
                            <span className="chip chip--want">
                              {ITEM_STATUS[i.status]}
                            </span>
                          ) : null}
                          {i.inRoomOnly ? (
                            <span className="chip">ใช้ในห้องเท่านั้น</span>
                          ) : null}
                        </span>
                        <span className="adm-row__meta">
                          {[
                            i.code,
                            i.location ?? "ยังไม่ระบุตำแหน่ง",
                            i.category,
                            i.kind === "consumable" ? "วัสดุสิ้นเปลือง" : "",
                          ]
                            .filter(Boolean)
                            .join(" / ")}
                        </span>
                      </span>
                      <span className="adm-row__state">
                        {i.qty} {i.unit}
                        {outQty(inv.holders, i.id)
                          ? ` ถูกยืม ${outQty(inv.holders, i.id)}`
                          : ""}
                      </span>
                      <Icon name="pencil" className="icon--sm adm-row__go" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash">ไม่พบอุปกรณ์ที่ตรงกับคำค้น</p>
            )}
          </>
        ) : (
          <p className="dash">
            ยังไม่มีรายการ เพิ่มทีละรายการด้วยปุ่มเพิ่มอุปกรณ์ หรือนำเข้าทั้งทะเบียนจากไฟล์ด้านล่าง
          </p>
        )}
      </section>

      <ImportCard disabled={pending || Boolean(dbError)} run={run} />

      <LocationsCard
        locations={inv.locations}
        items={inv.items}
        disabled={pending || Boolean(dbError)}
        run={run}
      />

      <SettingsCard
        key={`${inv.settings.loanDays}-${inv.settings.maxRenewals}`}
        loanDays={inv.settings.loanDays}
        maxRenewals={inv.settings.maxRenewals}
        disabled={pending || Boolean(dbError)}
        run={run}
      />

      {editing ? (
        <ItemForm
          item={editing === "new" ? null : editing}
          locations={inv.locations}
          held={editing === "new" ? 0 : outQty(inv.holders, editing.id)}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null);
            setError("");
            setDone(message);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

type Run = (
  fn: () => Promise<Result>,
  ok: string | ((r: Result) => string),
) => void;

// นำเข้าทะเบียนจากไฟล์ CSV ที่ส่งออกจากชีตของวันจัดห้อง
function ImportCard({ disabled, run }: { disabled: boolean; run: Run }) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [file, setFile] = useState("");

  const read = async (f: File | undefined) => {
    if (!f) return;
    const parsed = rowsToItems(parseCsv(await f.text()));
    setFile(f.name);
    setRows(parsed.items);
    setProblems(parsed.errors);
  };
  const template = `data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`;

  return (
    <section className="card" aria-labelledby="ia-import">
      <CardHead title="นำเข้าจากไฟล์" id="ia-import" />
      <p className="ia-note">
        ใช้กับทะเบียนที่กรอกใน Google Sheets วันจัดห้อง ดาวน์โหลดแบบฟอร์ม กรอกตามหัวตาราง
        แล้วส่งออกเป็น CSV มานำเข้าที่นี่ แถวที่มีรหัสตรงกับของเดิมจะถูกแก้ทับ
        แถวที่ไม่มีรหัสจะถูกเพิ่มใหม่ทุกครั้ง
      </p>
      <div className="ia-import">
        <a className="btn" href={template} download="ทะเบียนอุปกรณ์-503.csv">
          <Icon name="download" />
          ดาวน์โหลดแบบฟอร์ม
        </a>
        <label className="btn">
          <Icon name="upload" />
          เลือกไฟล์ CSV
          <input
            className="visually-hidden"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              void read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {rows.length ? (
          <button
            type="button"
            className="btn"
            disabled={disabled}
            onClick={() =>
              run(
                async () => {
                  const res = await importItems(rows);
                  if (!res.error) {
                    setRows([]);
                    setProblems([]);
                    setFile("");
                  }
                  return res;
                },
                (r) => `นำเข้าแล้ว ${r.count ?? 0} รายการ`,
              )
            }
          >
            นำเข้า {rows.length} รายการ
          </button>
        ) : null}
      </div>
      {file ? (
        <p className="field__help">
          {file}: อ่านได้ {rows.length} รายการ
          {problems.length ? ` ข้าม ${problems.length} แถว` : ""}
        </p>
      ) : null}
      {problems.length ? (
        <ul className="ia-problems">
          {problems.slice(0, 8).map((p) => (
            <li key={p}>{p}</li>
          ))}
          {problems.length > 8 ? <li>อีก {problems.length - 8} แถว</li> : null}
        </ul>
      ) : null}
    </section>
  );
}

// ตำแหน่งจัดเก็บ: รหัสและชื่อ รูปแบบของรหัสแล็บเป็นคนกำหนด
function LocationsCard({
  locations,
  items,
  disabled,
  run,
}: {
  locations: InvLocation[];
  items: InvItem[];
  disabled: boolean;
  run: Run;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const countAt = (c: string) => items.filter((i) => i.location === c).length;
  const add = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      const res = await saveLocation({ code, name, parent: parent || null });
      if (!res.error) {
        setCode("");
        setName("");
      }
      return res;
    }, "บันทึกตำแหน่งแล้ว");
  };

  return (
    <section className="card" aria-labelledby="ia-loc">
      <CardHead title="ตำแหน่งจัดเก็บ" id="ia-loc">
        <span className="count">{locations.length}</span>
      </CardHead>
      <p className="ia-note">
        รหัสตำแหน่งคือรหัสที่ติดไว้บนตู้ ชั้น หรือลิ้นชัก ใส่รหัสเดิมซ้ำเพื่อแก้ชื่อ
        ตำแหน่งที่อุปกรณ์อ้างถึงแต่ยังไม่มีในรายการจะถูกสร้างให้ตอนบันทึกอุปกรณ์
      </p>
      {locations.length ? (
        <ul className="adm-list">
          {locations.map((l) => (
            <li key={l.code} className="ia-loc">
              <span className="adm-row__main">
                <span className="adm-row__name">
                  {l.code}
                  {l.name ? (
                    <span className="ia-loc__name">{l.name}</span>
                  ) : null}
                </span>
                <span className="adm-row__meta">
                  {l.parent ? `อยู่ใน ${l.parent} ` : ""}
                  อุปกรณ์ {countAt(l.code)} รายการ
                </span>
              </span>
              <button
                type="button"
                className="btn"
                disabled={disabled}
                onClick={() =>
                  run(() => deleteLocation(l.code), `นำตำแหน่ง ${l.code} ออกแล้ว`)
                }
              >
                นำออก
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dash">ยังไม่มีตำแหน่ง เพิ่มได้จากช่องด้านล่าง</p>
      )}
      <form className="ia-add" onSubmit={add}>
        <label className="form__row">
          <span className="form__label">รหัสตำแหน่ง</span>
          <input
            className="input"
            required
            maxLength={24}
            pattern="[A-Za-z0-9][A-Za-z0-9._/\-]*"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <label className="form__row">
          <span className="form__label">ชื่อ (ไม่บังคับ)</span>
          <input
            className="input"
            maxLength={80}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="form__row">
          <span className="form__label">อยู่ใน (ไม่บังคับ)</span>
          <span className="pick">
            <select
              className="select"
              value={parent}
              onChange={(e) => setParent(e.target.value)}
            >
              <option value="">ไม่ได้อยู่ในตำแหน่งอื่น</option>
              {locations.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} {l.name}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </span>
        </label>
        <button className="btn" type="submit" disabled={disabled}>
          บันทึกตำแหน่ง
        </button>
      </form>
    </section>
  );
}

// จำนวนวันที่ยืมได้ต่อครั้ง และจำนวนครั้งที่ยืมต่อได้
function SettingsCard({
  loanDays,
  maxRenewals,
  disabled,
  run,
}: {
  loanDays: number;
  maxRenewals: number;
  disabled: boolean;
  run: Run;
}) {
  const [days, setDays] = useState(String(loanDays));
  const [renewals, setRenewals] = useState(String(maxRenewals));
  const save = (e: FormEvent) => {
    e.preventDefault();
    run(
      () =>
        saveLoanSettings({
          loanDays: Number(days),
          maxRenewals: Number(renewals),
        }),
      "บันทึกเงื่อนไขการยืมแล้ว",
    );
  };
  return (
    <section className="card" aria-labelledby="ia-rules">
      <CardHead title="เงื่อนไขการยืม" id="ia-rules" />
      <p className="ia-note">
        ใช้กับการยืมครั้งถัดไป รายการที่ยืมอยู่แล้วใช้กำหนดคืนเดิม สิทธิ์เข้าห้อง 503
        และการระงับสิทธิ์ยืมของสมาชิกแต่ละคน ตั้งได้ที่{" "}
        <Link href="/manage/members">รายชื่อสมาชิก</Link>
      </p>
      <form className="ia-add ia-add--tight" onSubmit={save}>
        <label className="form__row">
          <span className="form__label">ยืมได้ครั้งละ (วัน)</span>
          <input
            className="input input--num"
            type="number"
            inputMode="numeric"
            required
            min={LOAN_LIMITS.loanDays[0]}
            max={LOAN_LIMITS.loanDays[1]}
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        <label className="form__row">
          <span className="form__label">ยืมต่อได้ (ครั้ง)</span>
          <input
            className="input input--num"
            type="number"
            inputMode="numeric"
            required
            min={LOAN_LIMITS.maxRenewals[0]}
            max={LOAN_LIMITS.maxRenewals[1]}
            value={renewals}
            onChange={(e) => setRenewals(e.target.value)}
          />
        </label>
        <button className="btn" type="submit" disabled={disabled}>
          บันทึกเงื่อนไข
        </button>
      </form>
    </section>
  );
}

// เพิ่มหรือแก้อุปกรณ์หนึ่งรายการ
function ItemForm({
  item,
  locations,
  held,
  onClose,
  onDone,
}: {
  item: InvItem | null;
  locations: InvLocation[];
  held: number; // จำนวนที่ถูกยืมอยู่
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [f, setF] = useState<Omit<InvItem, "id">>({
    code: item?.code ?? "",
    name: item?.name ?? "",
    category: item?.category ?? "",
    kind: item?.kind ?? "tool",
    qty: item?.qty ?? 1,
    unit: item?.unit ?? "ชิ้น",
    location: item?.location ?? "",
    status: item?.status ?? "ok",
    outsidersOk: item?.outsidersOk ?? true,
    inRoomOnly: item?.inRoomOnly ?? false,
    note: item?.note ?? "",
  });
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await saveItem(item?.id ?? null, f).catch(() => ({
        error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      onDone(item ? `บันทึก ${f.name} แล้ว` : `เพิ่ม ${f.name} แล้ว`);
    });
  };
  const remove = () =>
    start(async () => {
      if (!item) return;
      setError("");
      const res = await deleteItem(item.id).catch(() => ({
        error: "ลบไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      onDone(`ลบ ${item.name} แล้ว`);
    });

  return (
    <Modal
      title={item ? "แก้ไขอุปกรณ์" : "เพิ่มอุปกรณ์"}
      id="ia-form"
      wide
      onClose={onClose}
      onSubmit={save}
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
            บันทึก
          </button>
        </>
      }
    >
      <div className="form">
        <label className="form__row">
          <span className="form__label">ชื่ออุปกรณ์</span>
          <input
            className="input"
            required
            maxLength={120}
            value={f.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </label>
        <div className="form__two">
          <label className="form__row">
            <span className="form__label">รหัส (ไม่บังคับ)</span>
            <input
              className="input"
              maxLength={32}
              autoComplete="off"
              value={f.code ?? ""}
              onChange={(e) => set("code", e.target.value)}
            />
            <span className="field__help">
              ใช้ตัวอักษรอังกฤษ ตัวเลข และ . _ / - ต้องไม่ซ้ำกับรายการอื่น
            </span>
          </label>
          <label className="form__row">
            <span className="form__label">หมวด (ไม่บังคับ)</span>
            <input
              className="input"
              maxLength={40}
              value={f.category}
              onChange={(e) => set("category", e.target.value)}
            />
          </label>
        </div>
        <fieldset className="form__row mf__set">
          <legend className="form__label">ชนิด</legend>
          <div className="seg" role="radiogroup">
            {(Object.keys(ITEM_KIND) as ItemKind[]).map((k) => (
              <label key={k} className="seg__opt">
                <input
                  type="radio"
                  name="ia-kind"
                  checked={f.kind === k}
                  onChange={() => set("kind", k)}
                />
                <span>{ITEM_KIND[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="form__two">
          <label className="form__row">
            <span className="form__label">
              {f.kind === "tool" ? "จำนวนทั้งหมดที่แล็บมี" : "จำนวนคงเหลือ"}
            </span>
            <input
              className="input input--num"
              type="number"
              inputMode="numeric"
              required
              min={0}
              max={100000}
              value={String(f.qty)}
              onChange={(e) => set("qty", Number(e.target.value))}
            />
            {held ? (
              <span className="field__help">
                รวมที่ถูกยืมอยู่ {held} {f.unit}
              </span>
            ) : null}
          </label>
          <label className="form__row">
            <span className="form__label">หน่วยนับ</span>
            <input
              className="input"
              required
              maxLength={12}
              value={f.unit}
              onChange={(e) => set("unit", e.target.value)}
            />
          </label>
        </div>
        <label className="form__row">
          <span className="form__label">รหัสตำแหน่ง (ไม่บังคับ)</span>
          <input
            className="input"
            maxLength={24}
            autoComplete="off"
            list="ia-locations"
            value={f.location ?? ""}
            onChange={(e) => set("location", e.target.value)}
          />
          <datalist id="ia-locations">
            {locations.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </datalist>
        </label>
        <fieldset className="form__row mf__set">
          <legend className="form__label">สถานะ</legend>
          <div className="seg" role="radiogroup">
            {(Object.keys(ITEM_STATUS) as ItemStatus[]).map((s) => (
              <label key={s} className="seg__opt">
                <input
                  type="radio"
                  name="ia-status"
                  checked={f.status === s}
                  onChange={() => set("status", s)}
                />
                <span>{ITEM_STATUS[s]}</span>
              </label>
            ))}
          </div>
          <span className="field__help">
            ส่งซ่อม: ยังแสดงในรายการแต่ยืมไม่ได้ เลิกใช้: ไม่แสดงในหน้าอุปกรณ์
          </span>
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            checked={f.inRoomOnly}
            onChange={(e) => set("inRoomOnly", e.target.checked)}
          />
          ใช้ในห้องเท่านั้น
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={f.outsidersOk}
            onChange={(e) => set("outsidersOk", e.target.checked)}
          />
          ผู้ที่ไม่ใช่สมาชิกยืมได้
        </label>
        <label className="form__row">
          <span className="form__label">หมายเหตุ (ไม่บังคับ)</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={300}
            value={f.note}
            onChange={(e) => set("note", e.target.value)}
          />
        </label>
        {item ? (
          <div className="danger">
            {asking ? (
              <>
                <p>
                  ลบ {item.name} ออกจากทะเบียน ลบได้เฉพาะรายการที่ไม่เคยถูกยืม
                  ถ้าเคยถูกยืมให้ตั้งสถานะเป็นเลิกใช้แทน
                </p>
                <div className="danger__act">
                  <button
                    className="btn btn--danger"
                    type="button"
                    disabled={pending}
                    onClick={remove}
                  >
                    ลบรายการนี้
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setAsking(false)}
                  >
                    ไม่ลบ
                  </button>
                </div>
              </>
            ) : (
              <button
                className="btn"
                type="button"
                onClick={() => setAsking(true)}
              >
                ลบรายการนี้
              </button>
            )}
          </div>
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
