"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
import {
  deleteEvent,
  saveEvent,
  type SaveState,
} from "@/app/(app)/manage/events/actions";
import { Icon } from "@/components/icons";
import { RichField } from "@/components/rich-field";
import { useRoster } from "@/components/roster";
import { CardHead } from "@/components/ui";
import {
  DONE_DEFAULT,
  FIELD_ICON,
  FIELD_LABEL,
  FIELD_TYPES,
  LIMIT,
  newFieldId,
  type FieldType,
  type FormField,
  type EventAccess,
  type OpenEvent,
} from "@/lib/open-event-format";
import { dayKey } from "@/lib/thai-date";
import { uploadImage } from "@/lib/upload";

// ฟอร์มสร้างและแก้อีเวนต์ที่เปิดรับสมัคร: ข้อมูลที่คนนอกเห็น รูปปก รายละเอียด (แทรกรูปและลิงก์ในเนื้อความ) และช่องในฟอร์มสมัคร
// ช่องในฟอร์มคล้าย Google Form: ข้อความสั้น ข้อความยาว ตัวเลือก แนบรูป แนบไฟล์
// แต่ละช่องมีชื่อคอลัมน์ ใช้เป็นหัวตารางในไฟล์ Excel ของใบสมัคร
// รูปของอีเวนต์ย่อในเครื่องแล้วส่งเข้า bucket media โฟลเดอร์ events/ (กฎของ storage ยอมเฉพาะกรรมการ)

const uploadEventImage = (file: File) =>
  uploadImage(file, `events/${new Date().getFullYear()}`);

// ฟอร์มใหม่เริ่มด้วยช่องที่เกือบทุกอีเวนต์ต้องมี แก้หรือนำออกได้ (id คงที่ เพื่อให้ฝั่งเซิร์ฟเวอร์กับเบราว์เซอร์ได้ค่าเดียวกัน)
const STARTER: FormField[] = [
  { id: "fstart01", type: "short", label: "ชื่อ นามสกุล", column: "ชื่อ", required: true },
  { id: "fstart02", type: "short", label: "ช่องทางติดต่อ", column: "ติดต่อ", required: true },
];

export function EventForm({
  initial,
  responses = 0,
  canUpload,
  managers,
}: {
  initial?: OpenEvent & Partial<EventAccess>;
  responses?: number;
  canUpload: boolean;
  managers: { ids: string[]; everyone: boolean };
}) {
  const [state, action, saving] = useActionState<SaveState, FormData>(
    saveEvent,
    {},
  );
  const [fields, setFields] = useState<FormField[]>(
    initial?.fields ?? STARTER,
  );
  const [cover, setCover] = useState(initial?.cover ?? "");
  const [kmitl, setKmitl] = useState(initial?.kmitlOnly ?? false);
  const [once, setOnce] = useState(initial?.onePerAccount ?? false);
  const [edit, setEdit] = useState(initial?.allowEdit ?? false);
  const [busy, setBusy] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const coverInput = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined, done: (url: string) => void) => {
    if (!file) return;
    setUploadError("");
    setBusy((n) => n + 1);
    try {
      done(await uploadEventImage(file));
    } catch (e) {
      setUploadError(
        `${file.name}: ${e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ"}`,
      );
    } finally {
      setBusy((n) => n - 1);
    }
  };

  const onBusy = (d: 1 | -1) => setBusy((n) => n + d);

  const patch = (id: string, p: Partial<FormField>) =>
    setFields((list) => list.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const move = (i: number, by: -1 | 1) =>
    setFields((list) => {
      const next = [...list];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  const add = (type: FieldType) =>
    setFields((list) => [
      ...list,
      {
        id: newFieldId(),
        type,
        label: "",
        column: "",
        required: false,
        ...(type === "choice" ? { options: ["", ""] } : {}),
      },
    ]);

  return (
    <form className="stack stack--full" action={action}>
      <input type="hidden" name="id" value={initial?.id ?? ""} />
      <input type="hidden" name="cover" value={cover} />
      <input type="hidden" name="fields" value={JSON.stringify(fields)} />

      <section className="card">
        <CardHead title={initial ? "แก้อีเวนต์" : "สร้างอีเวนต์"}>
          <Link className="btn" href="/manage/events">
            กลับไปรายการ
          </Link>
        </CardHead>
        <div className="form">
          <div className="form__row">
            <label className="form__label" htmlFor="e-title">
              ชื่ออีเวนต์
            </label>
            <input
              className="input"
              id="e-title"
              name="title"
              required
              maxLength={120}
              defaultValue={initial?.title}
              placeholder="เช่น รับสมัครสมาชิกใหม่ 2570"
            />
          </div>
          <div className="form__two">
            <div className="form__row">
              <label className="form__label" htmlFor="e-tag">
                ป้ายบนการ์ด
              </label>
              <input
                className="input"
                id="e-tag"
                name="tag"
                maxLength={40}
                defaultValue={initial?.tag ?? "อีเวนต์"}
                placeholder="เช่น รับสมาชิกใหม่ ค่าย"
              />
            </div>
            <div className="form__row">
              <label className="form__label" htmlFor="e-closes">
                วันปิดรับสมัคร (ไม่บังคับ)
              </label>
              <input
                className="input"
                id="e-closes"
                name="closes"
                type="date"
                defaultValue={initial?.closesAt ? dayKey(initial.closesAt) : ""}
              />
            </div>
          </div>
          <div className="form__row">
            <span className="form__label">รูปปก</span>
            <div className="uploads">
              {cover ? (
                <div className="upload">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover} alt="รูปปก" />
                  <button
                    type="button"
                    className="ibtn"
                    aria-label="นำรูปปกออก"
                    onClick={() => setCover("")}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="upload upload--add"
                  onClick={() => coverInput.current?.click()}
                  disabled={!canUpload}
                >
                  <Icon name="image" />
                  <span>เลือกรูปปก</span>
                </button>
              )}
            </div>
            <input
              ref={coverInput}
              className="visually-hidden"
              type="file"
              accept="image/*"
              tabIndex={-1}
              onChange={(e) => {
                void upload(e.target.files?.[0], setCover);
                e.target.value = "";
              }}
            />
          </div>

          <RichField
            id="e-detail"
            name="detail"
            label="รายละเอียด"
            initial={initial?.detail ?? ""}
            maxLength={6000}
            canUpload={canUpload}
            upload={uploadEventImage}
            onBusy={onBusy}
            emptyPreview="ยังไม่มีรายละเอียด"
          />
          {!canUpload ? (
            <p className="form__error">ยังไม่ได้ตั้งค่า Supabase จึงยังใส่รูปไม่ได้</p>
          ) : null}
          {uploadError ? (
            <p className="form__error" role="alert">
              {uploadError}
            </p>
          ) : null}
        </div>
      </section>

      <section className="card">
        <CardHead title="ฟอร์มสมัคร">
          <span className="count">{fields.length}</span>
        </CardHead>
        <p className="lede">
          ผู้สมัครกรอกช่องเหล่านี้ที่หน้าอีเวนต์ ชื่อคอลัมน์คือหัวตารางในไฟล์ Excel
          ไม่ใส่จะใช้คำถามแทน
        </p>
        {responses > 0 ? (
          <p className="hint">
            มีใบสมัครแล้ว {responses} ใบ ถ้านำช่องออก คำตอบของช่องนั้นจะไม่อยู่ในไฟล์ Excel
            แก้คำถามหรือชื่อคอลัมน์ได้ คำตอบเดิมยังอยู่
          </p>
        ) : null}
        {fields.length ? (
          <ol className="qlist">
            {fields.map((f, i) => (
              <li key={f.id} className="qfield">
                <div className="qfield__head">
                  <span className="chip">
                    <Icon name={FIELD_ICON[f.type]} className="icon--sm" />
                    {FIELD_LABEL[f.type]}
                  </span>
                  <span className="qfield__tools">
                    <button
                      type="button"
                      className="ibtn"
                      aria-label={`เลื่อนช่องที่ ${i + 1} ขึ้น`}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <Icon name="chevron" className="icon--up" />
                    </button>
                    <button
                      type="button"
                      className="ibtn"
                      aria-label={`เลื่อนช่องที่ ${i + 1} ลง`}
                      disabled={i === fields.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <Icon name="chevron" />
                    </button>
                    <button
                      type="button"
                      className="ibtn"
                      aria-label={`นำช่องที่ ${i + 1} ออก`}
                      onClick={() => setFields((list) => list.filter((x) => x.id !== f.id))}
                    >
                      <Icon name="x" />
                    </button>
                  </span>
                </div>
                <div className="form__two">
                  <div className="form__row">
                    <label className="form__label" htmlFor={`${f.id}-l`}>
                      คำถาม
                    </label>
                    <input
                      className="input"
                      id={`${f.id}-l`}
                      maxLength={LIMIT.label}
                      value={f.label}
                      placeholder="เช่น ชั้นปี"
                      onChange={(e) => patch(f.id, { label: e.target.value })}
                    />
                  </div>
                  <div className="form__row">
                    <label className="form__label" htmlFor={`${f.id}-c`}>
                      ชื่อคอลัมน์
                    </label>
                    <input
                      className="input"
                      id={`${f.id}-c`}
                      maxLength={LIMIT.column}
                      value={f.column}
                      placeholder={f.label || "ใช้คำถามแทน"}
                      onChange={(e) => patch(f.id, { column: e.target.value })}
                    />
                  </div>
                </div>
                {f.type === "choice" ? (
                  <div className="form__row">
                    <span className="form__label">ตัวเลือก</span>
                    <ul className="qopts">
                      {(f.options ?? []).map((o, j) => (
                        <li key={j} className="qopt">
                          <input
                            className="input"
                            aria-label={`ตัวเลือกที่ ${j + 1} ของช่องที่ ${i + 1}`}
                            maxLength={LIMIT.option}
                            value={o}
                            placeholder={`ตัวเลือก ${j + 1}`}
                            onChange={(e) =>
                              patch(f.id, {
                                options: (f.options ?? []).map((x, k) =>
                                  k === j ? e.target.value : x,
                                ),
                              })
                            }
                          />
                          <button
                            type="button"
                            className="ibtn"
                            aria-label={`นำตัวเลือกที่ ${j + 1} ออก`}
                            disabled={(f.options ?? []).length <= 2}
                            onClick={() =>
                              patch(f.id, {
                                options: (f.options ?? []).filter((_, k) => k !== j),
                              })
                            }
                          >
                            <Icon name="x" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {(f.options ?? []).length < LIMIT.options ? (
                      <div>
                        <button
                          type="button"
                          className="btn"
                          onClick={() =>
                            patch(f.id, { options: [...(f.options ?? []), ""] })
                          }
                        >
                          <Icon name="plus" />
                          เพิ่มตัวเลือก
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {f.type === "file" ? (
                  <p className="field__help">
                    รับ PDF รูป และเอกสาร Office ไม่เกิน {LIMIT.fileMb} MB ต่อไฟล์
                  </p>
                ) : null}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={f.required}
                    onChange={(e) => patch(f.id, { required: e.target.checked })}
                  />
                  <span>จำเป็นต้องกรอก</span>
                </label>
              </li>
            ))}
          </ol>
        ) : (
          <p className="hint">ยังไม่มีช่อง ผู้สมัครจะส่งใบสมัครเปล่าไม่ได้ เพิ่มช่องได้ที่ปุ่มด้านล่าง</p>
        )}
        {fields.length < LIMIT.fields ? (
          <div className="qadd" role="group" aria-label="เพิ่มช่อง">
            {FIELD_TYPES.map((t) => (
              <button key={t} type="button" className="btn" onClick={() => add(t)}>
                <Icon name={FIELD_ICON[t]} />
                {FIELD_LABEL[t]}
              </button>
            ))}
          </div>
        ) : null}
        <div className="qwho">
          <div className="qopts-row">
            <label className="check">
              <input
                type="checkbox"
                name="kmitl_only"
                checked={kmitl}
                onChange={(e) => {
                  setKmitl(e.target.checked);
                  if (!e.target.checked) {
                    setOnce(false);
                    setEdit(false);
                  }
                }}
              />
              <span>รับเฉพาะนักศึกษา KMITL</span>
            </label>
            <label className="check" data-off={!kmitl || undefined}>
              <input
                type="checkbox"
                name="one_per_account"
                checked={once}
                disabled={!kmitl}
                onChange={(e) => {
                  setOnce(e.target.checked);
                  if (!e.target.checked) setEdit(false);
                }}
              />
              <span>ส่งได้ครั้งเดียว</span>
            </label>
            <label className="check" data-off={!once || undefined}>
              <input
                type="checkbox"
                name="allow_edit"
                checked={edit}
                disabled={!once}
                onChange={(e) => setEdit(e.target.checked)}
              />
              <span>แก้ไขคำตอบได้</span>
            </label>
          </div>
          <p className="field__help">
            {!kmitl
              ? "ติ๊ก รับเฉพาะนักศึกษา KMITL แล้วผู้สมัครต้องเข้าสู่ระบบด้วยบัญชี @kmitl.ac.th ก่อนกรอก อีเมลของผู้สมัครจะอยู่ในตารางใบสมัครกับไฟล์ Excel และเลือก ส่งได้ครั้งเดียว ได้"
              : !once
                ? "ผู้สมัครต้องเข้าสู่ระบบด้วยบัญชี @kmitl.ac.th ก่อนกรอก ส่งซ้ำได้หลายใบ ติ๊ก ส่งได้ครั้งเดียว เพื่อจำกัดบัญชีละหนึ่งใบ และเลือก แก้ไขคำตอบได้"
                : edit
                  ? "บัญชีละหนึ่งใบ ผู้สมัครกลับมาแก้คำตอบของตัวเองได้จนกว่าจะปิดรับ ตารางใบสมัครบอกเวลาที่แก้ล่าสุด"
                  : "บัญชีละหนึ่งใบ ส่งแล้วแก้ไม่ได้"}
          </p>
        </div>
        <div className="qwho">
          <RichField
            id="e-done"
            name="done_message"
            label="ข้อความหลังส่งสำเร็จ (ไม่บังคับ)"
            initial={initial?.doneMessage ?? ""}
            maxLength={3000}
            rows={6}
            canUpload={canUpload}
            upload={uploadEventImage}
            onBusy={onBusy}
            emptyPreview={DONE_DEFAULT}
            help={`ผู้สมัครเห็นข้อความนี้หลังส่งใบสมัคร เช่น ขั้นตอนถัดไป หรือลิงก์กลุ่มไลน์ ไม่ใส่จะแสดงว่า ${DONE_DEFAULT}`}
          />
        </div>
      </section>

      <OwnersCard initial={initial} managers={managers} />

      <section className="card">
        <div className="form__end">
          <span className="qchecks">
            <label className="check">
              <input
                type="checkbox"
                name="is_public"
                defaultChecked={initial?.isPublic ?? false}
              />
              <span>แสดงบนหน้าเว็บ</span>
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="accepting"
                defaultChecked={initial?.accepting ?? true}
              />
              <span>เปิดรับสมัคร</span>
            </label>
          </span>
          {state.error ? (
            <p className="form__error" role="alert">
              {state.error}
            </p>
          ) : null}
          <button
            type="submit"
            className="btn btn--primary"
            disabled={saving || busy > 0 || fields.length === 0}
            data-state={saving ? "loading" : undefined}
          >
            {busy > 0 ? "รอรูปอัปโหลด" : "บันทึก"}
          </button>
        </div>
        <p className="field__help">
          ยังไม่เลือก แสดงบนหน้าเว็บ จะเป็นร่างที่บุคคลทั่วไปไม่เห็น นำเครื่องหมายถูกที่
          เปิดรับสมัคร ออกเพื่อปิดรับทันทีโดยหน้าอีเวนต์ยังอยู่
        </p>
        {initial ? <DeleteBox id={initial.id} responses={responses} /> : null}
      </section>
    </form>
  );
}

function DeleteBox({ id, responses }: { id: string; responses: number }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const confirm = () =>
    start(async () => {
      const res = await deleteEvent(id);
      if (res?.error) setError(res.error);
    });
  return (
    <div className="danger">
      {asking ? (
        <>
          <p>
            <strong>ลบอีเวนต์นี้ถาวร?</strong>{" "}
            {responses
              ? `ใบสมัคร ${responses} ใบ ไฟล์ของผู้สมัคร และรูปทั้งหมดจะถูกลบด้วย ดาวน์โหลดไฟล์ Excel เก็บไว้ก่อน กู้คืนไม่ได้`
              : "รูปทั้งหมดของอีเวนต์จะถูกลบด้วย กู้คืนไม่ได้"}
          </p>
          <div className="danger__act">
            <button
              type="button"
              className="btn"
              onClick={() => setAsking(false)}
              disabled={pending}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={confirm}
              disabled={pending}
              data-state={pending ? "loading" : undefined}
            >
              ลบอีเวนต์และใบสมัครทั้งหมด
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="btn btn--danger-quiet"
          onClick={() => setAsking(true)}
        >
          ลบอีเวนต์
        </button>
      )}
      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// ผู้รับผิดชอบ (0032): ผู้มีสิทธิ์รับสมัครที่ถูกเพิ่มเห็นและจัดการอีเวนต์นี้ได้ กรรมการเห็นทุกอันอยู่แล้ว
// ตัวเลือกคือสมาชิกที่ไม่ใช่กรรมการและมีสิทธิ์ events.manage (holdersOf ใน lib/roles.ts)
function OwnersCard({
  initial,
  managers,
}: {
  initial?: Partial<EventAccess>;
  managers: { ids: string[]; everyone: boolean };
}) {
  const { members, meId } = useRoster();
  const byId = new Map(members.map((m) => [m.id, m]));
  const eligible = new Set(managers.everyone ? members.map((m) => m.id) : managers.ids);
  // อีเวนต์ใหม่ที่ผู้มีสิทธิ์รับสมัครสร้างเอง: ใส่ตัวเองไว้ก่อน
  const [owners, setOwners] = useState<string[]>(
    initial?.owners ?? (meId && eligible.has(meId) ? [meId] : []),
  );
  const [shared, setShared] = useState(initial?.shared ?? false);
  const [pick, setPick] = useState("");
  const choices = [...eligible]
    .filter((id) => !owners.includes(id) && byId.has(id))
    .map((id) => byId.get(id)!)
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"));

  return (
    <section className="card" aria-labelledby="e-owners">
      <CardHead title="ผู้รับผิดชอบ" id="e-owners">
        <span className="count">{owners.length}</span>
      </CardHead>
      <input type="hidden" name="owners" value={JSON.stringify(owners)} />
      <div className="stack">
        {owners.length ? (
          <ul className="role-people">
            {owners.map((id) => {
              const m = byId.get(id);
              const nick = m?.nick ?? "สมาชิกที่ไม่อยู่ในรายชื่อ";
              return (
                <li key={id} className="role-person">
                  <span className="role-person__name" title={m?.year}>
                    {id === meId ? `${nick} (คุณ)` : nick}
                  </span>
                  <button
                    type="button"
                    className="ibtn ibtn--plain"
                    aria-label={`นำ ${nick} ออกจากผู้รับผิดชอบ`}
                    onClick={() => setOwners((x) => x.filter((v) => v !== id))}
                  >
                    <Icon name="x" className="icon--sm" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dash">ยังไม่มีผู้รับผิดชอบ</p>
        )}
        {choices.length ? (
          <div className="role-add">
            <label className="pick">
              <span className="visually-hidden">เลือกผู้รับผิดชอบ</span>
              <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">เลือกผู้ที่มีสิทธิ์รับสมัคร</option>
                {choices.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nick} {m.year}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </label>
            <button
              type="button"
              className="btn"
              disabled={!pick || owners.length >= LIMIT.owners}
              onClick={() => {
                setOwners((x) => [...x, pick]);
                setPick("");
              }}
            >
              <Icon name="plus" />
              เพิ่ม
            </button>
          </div>
        ) : eligible.size === 0 ? (
          <p className="field__help">
            ยังไม่มีสมาชิกที่มีสิทธิ์รับสมัคร ให้สิทธิ์ได้ที่หน้า Role และสิทธิ์
          </p>
        ) : null}
        <label className="check">
          <input
            type="checkbox"
            name="shared"
            checked={shared}
            onChange={(e) => setShared(e.target.checked)}
          />
          <span>ผู้ที่มีสิทธิ์รับสมัครทุกคนเห็น</span>
        </label>
        <p className="field__help">
          {shared
            ? "ผู้ที่มีสิทธิ์รับสมัครทุกคนเห็นและจัดการอีเวนต์นี้ได้ รวมถึงใบสมัคร กรรมการเห็นทุกอีเวนต์"
            : "เฉพาะผู้รับผิดชอบเห็นและจัดการอีเวนต์นี้ได้ รวมถึงใบสมัคร กรรมการเห็นทุกอีเวนต์"}
        </p>
      </div>
    </section>
  );
}
