"use client";

import { PROFILENAME_MAX, typingProfilename } from "@/lib/profilename";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { TRACK_GROUPS } from "@/lib/data";
import { LAB_NAME, type Lab } from "@/lib/landing";
import type { AdminMember } from "@/lib/members-admin";
import {
  addMember,
  removeMember,
  updateMember,
  type MemberInput,
} from "./actions";

// หน้าจัดการสมาชิกของกรรมการ: รายชื่อทุกคนที่ล็อกอินได้ กดแถวเพื่อแก้ หรือกดเพิ่มสมาชิก
// แสดงรหัสนักศึกษาและอีเมล หน้านี้จึงเปิดได้เฉพาะกรรมการ (ตรวจใน page.tsx และกฎของฐานข้อมูล)
const YEAR_OPTIONS = [
  { value: "1", label: "ปี 1" },
  { value: "2", label: "ปี 2" },
  { value: "3", label: "ปี 3" },
  { value: "4", label: "ปี 4" },
  { value: "grad", label: "ป.โท" },
];
const yearLabel = (y: string) =>
  YEAR_OPTIONS.find((o) => o.value === y)?.label ?? y;
const LABS: Lab[] = ["hardware", "smc"];

export function MembersAdminClient({
  items,
  holding,
  myStudentId,
  emailDomain,
  dbError,
  iAmCommittee,
}: {
  items: AdminMember[];
  holding: Record<string, number>; // slug กับจำนวนรายการอุปกรณ์ที่ยืมอยู่
  myStudentId: string;
  emailDomain: string;
  dbError?: string;
  iAmCommittee: boolean; // ผู้ที่มีแค่สิทธิ์รับและแก้สมาชิก ตั้งกรรมการและหัวหน้าสายไม่ได้ และแก้กรรมการไม่ได้ (0022)
}) {
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [editing, setEditing] = useState<AdminMember | "new" | null>(null);
  const [done, setDone] = useState("");
  const query = q.trim().toLowerCase();
  const list = items.filter(
    (m) =>
      (!year || m.year === year) &&
      (!query ||
        m.nickname.toLowerCase().includes(query) ||
        m.studentId.includes(query)),
  );
  const committee = items.filter((m) => m.committee).length;
  const noCard = items.filter((m) => !m.slug).length;

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>รายชื่อสมาชิก</h1>
            <p className="lede">
              สมาชิกในรายชื่อนี้เข้าสู่ระบบได้ ตอนนี้มี {items.length} คน เป็นกรรมการ{" "}
              {committee} คน
              {noCard ? ` ยังไม่มีการ์ด ${noCard} คน` : ""}
            </p>
          </div>
        </div>
        <button
          className="btn btn--primary"
          type="button"
          disabled={Boolean(dbError)}
          onClick={() => setEditing("new")}
        >
          <Icon name="plus" />
          เพิ่มสมาชิก
        </button>
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}
      {done ? (
        <p className="form__ok" role="status">
          {done}
        </p>
      ) : null}

      <section className="card" aria-labelledby="adm-list">
        <CardHead title="รายชื่อ" id="adm-list">
          <span className="count">{list.length}</span>
        </CardHead>
        <div className="filterbar">
          <label className="pick">
            <span className="visually-hidden">ชั้นปี</span>
            <select
              className="select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="">ทุกชั้นปี</option>
              {YEAR_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
          <label className="searchbox">
            <Icon name="search" />
            <span className="visually-hidden">ค้นหาสมาชิก</span>
            <input
              type="search"
              placeholder="ชื่อเล่นหรือรหัสนักศึกษา"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>
        {list.length ? (
          <ul className="adm-list">
            {list.map((m) => (
              <li key={m.studentId}>
                <button
                  type="button"
                  className="adm-row"
                  disabled={!iAmCommittee && m.committee}
                  onClick={() => setEditing(m)}
                >
                  <span className="adm-row__main">
                    <span className="adm-row__name">
                      {m.nickname}
                      {m.roles.map((r) => (
                        <span key={r} className="chip">
                          {r}
                        </span>
                      ))}
                      {m.leadTracks.length ? (
                        <span className="chip">หัวหน้าสาย</span>
                      ) : null}
                      {m.loanBlocked ? (
                        <span className="chip chip--want">ระงับสิทธิ์ยืม</span>
                      ) : null}
                    </span>
                    <span className="adm-row__meta">
                      {yearLabel(m.year)} รหัส {m.studentId}
                    </span>
                  </span>
                  <span className="adm-row__state">
                    {!iAmCommittee && m.committee
                      ? "แก้ได้เฉพาะกรรมการ"
                      : !m.slug
                      ? "ยังไม่มีการ์ด"
                      : m.isPublic
                        ? ""
                        : "ซ่อนจากหน้าสาธารณะ"}
                  </span>
                  <Icon name="pencil" className="icon--sm adm-row__go" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dash">
            {items.length ? "ไม่พบสมาชิกที่ตรงกับตัวกรอง" : "ยังอ่านรายชื่อไม่ได้"}
          </p>
        )}
      </section>

      {editing ? (
        <MemberForm
          key={editing === "new" ? "new" : editing.studentId}
          member={editing === "new" ? null : editing}
          isMe={editing !== "new" && editing.studentId === myStudentId}
          emailDomain={emailDomain}
          iAmCommittee={iAmCommittee}
          held={
            editing !== "new" && editing.slug ? (holding[editing.slug] ?? 0) : 0
          }
          onClose={(msg) => {
            setEditing(null);
            if (msg) setDone(msg);
          }}
        />
      ) : null}
    </div>
  );
}

function MemberForm({
  member,
  isMe,
  emailDomain,
  iAmCommittee,
  held,
  onClose,
}: {
  member: AdminMember | null;
  isMe: boolean;
  emailDomain: string;
  iAmCommittee: boolean;
  held: number; // จำนวนรายการอุปกรณ์ที่สมาชิกคนนี้ยืมอยู่
  onClose: (done?: string) => void;
}) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const creating = !member;
  const [f, setF] = useState<MemberInput>({
    studentId: member?.studentId ?? "",
    email: member?.email ?? "",
    nickname: member?.nickname ?? "",
    year: member?.year ?? "1",
    labs: member?.labs ?? ["hardware"],
    handle: "",
    isPublic: member ? member.isPublic || !member.slug : true,
    leadTracks: member?.leadTracks ?? [],
    firstName: member?.firstName ?? "",
    lastName: member?.lastName ?? "",
    roomAccess: member?.roomAccess ?? true,
    loanBlocked: member?.loanBlocked ?? false,
  });
  // อีเมลของสถาบันคือรหัสนักศึกษาตามด้วยโดเมน เติมให้จนกว่าคนกรอกจะแก้เอง
  const [emailTouched, setEmailTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof MemberInput>(k: K, v: MemberInput[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const el = dlg.current;
    if (!el || el.open) return;
    el.showModal();
    // showModal โฟกัสปุ่มปิดซึ่งเป็นตัวแรก ย้ายไปช่องกรอกแรกแทน จะได้พิมพ์ต่อได้เลย
    el.querySelector<HTMLElement>(
      'input:not([type="file"]):not([type="hidden"]), select, textarea',
    )?.focus();
  }, []);

  const run = async (what: string, fn: () => Promise<{ error?: string }>, okText: string) => {
    setSaving(true);
    setError("");
    const res = await fn().catch(() => ({
      error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
    }));
    setSaving(false);
    if (res.error) return setError(res.error);
    router.refresh();
    onClose(okText);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      "บันทึก",
      () => {
        // ส่งชื่อและนามสกุลเฉพาะเมื่อแก้จริง กันชื่อหายถ้าหน้านี้โหลดชื่อเดิมมาไม่ได้
        const nameChanged =
          (f.firstName ?? "") !== (member?.firstName ?? "") ||
          (f.lastName ?? "") !== (member?.lastName ?? "");
        const input = nameChanged
          ? f
          : { ...f, firstName: undefined, lastName: undefined };
        return creating ? addMember(input) : updateMember(input);
      },
      creating
        ? `เพิ่ม ${f.nickname} แล้ว เข้าสู่ระบบด้วย ${f.email} ได้ทันที`
        : `บันทึก ${f.nickname} แล้ว`,
    );
  };

  return (
    <dialog
      className="dialog"
      ref={dlg}
      aria-labelledby="mf-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog__head">
          <h2 id="mf-title">
            {creating ? "เพิ่มสมาชิก" : `แก้ไข ${member.nickname}`}
          </h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={() => onClose()}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body form mf">
          {creating ? (
            <div className="form__two">
              <label className="form__row">
                <span className="form__label">รหัสนักศึกษา</span>
                <input
                  className="input"
                  inputMode="numeric"
                  required
                  pattern="[0-9]{8}"
                  value={f.studentId}
                  placeholder="8 หลัก"
                  onChange={(e) => {
                    const id = e.target.value.replace(/\D/g, "").slice(0, 8);
                    setF((x) => ({
                      ...x,
                      studentId: id,
                      email: emailTouched
                        ? x.email
                        : id
                          ? `${id}${emailDomain}`
                          : "",
                    }));
                  }}
                />
              </label>
              <label className="form__row">
                <span className="form__label">อีเมลที่ใช้เข้าสู่ระบบ</span>
                <input
                  className="input"
                  type="email"
                  required
                  value={f.email}
                  placeholder={`รหัสนักศึกษา${emailDomain}`}
                  onChange={(e) => {
                    setEmailTouched(true);
                    set("email", e.target.value);
                  }}
                />
              </label>
            </div>
          ) : (
            <p className="mf__id">
              รหัส {member.studentId} เข้าสู่ระบบด้วย {member.email}
              {member.slug ? (
                <>
                  {" "}
                  <Link href={`/members/${member.slug}`}>เปิดโปรไฟล์</Link>
                </>
              ) : null}
            </p>
          )}

          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ชื่อเล่น</span>
              <input
                className="input"
                required
                maxLength={30}
                value={f.nickname}
                onChange={(e) => set("nickname", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">ชั้นปี</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.year}
                  onChange={(e) => set("year", e.target.value)}
                >
                  {YEAR_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
            </label>
          </div>

          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ชื่อ</span>
              <input
                className="input"
                maxLength={60}
                autoComplete="off"
                value={f.firstName ?? ""}
                onChange={(e) => set("firstName", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">นามสกุล</span>
              <input
                className="input"
                maxLength={60}
                autoComplete="off"
                value={f.lastName ?? ""}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </label>
          </div>
          <p className="field__help">
            ชื่อและนามสกุลเห็นเฉพาะสมาชิกที่เข้าสู่ระบบ
            บุคคลทั่วไปจะเห็นเมื่อเจ้าของเปิดแสดงเองในหน้าแก้โปรไฟล์ เว้นว่างได้
          </p>

          {creating || !member.slug ? (
            <label className="form__row">
              <span className="form__label">ชื่อโปรไฟล์</span>
              <input
                className="input"
                required={creating}
                value={f.handle}
                maxLength={PROFILENAME_MAX}
                placeholder="ภาษาอังกฤษตัวเล็ก เช่น nat"
                autoCapitalize="none"
                onChange={(e) =>
                  set(
                    "handle",
                    typingProfilename(e.target.value),
                  )
                }
              />
              <span className="field__help">
                {creating
                  ? "ใช้ในลิงก์หน้าโปรไฟล์ สมาชิกเปลี่ยนเองได้ภายหลัง"
                  : "สมาชิกคนนี้เข้าสู่ระบบได้แต่ยังไม่มีการ์ด ใส่ชื่อโปรไฟล์เพื่อสร้างการ์ด"}
              </span>
            </label>
          ) : null}

          <fieldset className="form__row mf__set">
            <legend className="form__label">แล็บ</legend>
            {LABS.map((l) => (
              <label key={l} className="check">
                <input
                  type="checkbox"
                  checked={f.labs.includes(l)}
                  onChange={(e) =>
                    set(
                      "labs",
                      e.target.checked
                        ? [...f.labs, l]
                        : f.labs.filter((x) => x !== l),
                    )
                  }
                />
                {LAB_NAME[l]}
              </label>
            ))}
          </fieldset>

          {/* บทบาท (กรรมการ และ role อื่น) ตั้งที่หน้า /manage/roles หัวหน้าสายตั้งได้เฉพาะกรรมการ */}
          {iAmCommittee ? (
            <>
          <p className="field__help">
            ตั้งกรรมการและ role อื่นที่หน้า <Link href="/manage/roles">Role และสิทธิ์</Link>
          </p>
          <details className="mf__leads" open={f.leadTracks.length > 0}>
            <summary>
              หัวหน้าสาย
              {f.leadTracks.length ? ` (${f.leadTracks.length} สาย)` : ""}
            </summary>
            <p className="field__help">
              หัวหน้าสายตรวจผลงานและแก้แผนที่ทักษะของสายที่ดูแลได้ โดยไม่ต้องเป็นกรรมการ
            </p>
            {TRACK_GROUPS.map((g) => (
              <fieldset key={g.name} className="mf__set mf__tracks">
                <legend>{g.name}</legend>
                {g.tracks.map((t) => (
                  <label key={t.id} className="check">
                    <input
                      type="checkbox"
                      checked={f.leadTracks.includes(t.id)}
                      onChange={(e) =>
                        set(
                          "leadTracks",
                          e.target.checked
                            ? [...f.leadTracks, t.id]
                            : f.leadTracks.filter((x) => x !== t.id),
                        )
                      }
                    />
                    {t.name}
                  </label>
                ))}
              </fieldset>
            ))}
          </details>

            </>
          ) : null}
          {iAmCommittee ? (
            <fieldset className="form__row mf__set">
              <legend className="form__label">ห้อง 503 และการยืมอุปกรณ์</legend>
              <label className="check">
                <input
                  type="checkbox"
                  checked={f.roomAccess}
                  onChange={(e) => set("roomAccess", e.target.checked)}
                />
                มีสิทธิ์เข้าห้อง 503
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={f.loanBlocked}
                  onChange={(e) => set("loanBlocked", e.target.checked)}
                />
                ระงับสิทธิ์ยืมอุปกรณ์
              </label>
              <span className="field__help">
                สมาชิกที่มีสิทธิ์เข้าห้อง 503 อนุมัติการยืม รับคืน และบันทึกการยืมของผู้ที่ไม่ใช่สมาชิกได้
                สมาชิกที่ถูกระงับสิทธิ์ส่งคำขอยืมและเบิกไม่ได้
              </span>
            </fieldset>
          ) : null}

          {!creating && member.slug ? (
            <label className="check">
              <input
                type="checkbox"
                checked={f.isPublic}
                onChange={(e) => set("isPublic", e.target.checked)}
              />
              แสดงการ์ดและโปรไฟล์ในหน้าสาธารณะ
            </label>
          ) : null}

          {!creating && !isMe ? (
            <div className="danger">
              {asking ? (
                <>
                  <p>
                    <strong>นำ {member.nickname} ออกจากแล็บ?</strong>{" "}
                    สมาชิกคนนี้จะเข้าสู่ระบบไม่ได้ เกรดที่นำเข้าจะถูกลบ
                    และการ์ดจะไม่แสดงในทุกหน้า
                  </p>
                  {held ? (
                    <p className="form__error" role="alert">
                      สมาชิกคนนี้ยังยืมอุปกรณ์อยู่ {held} รายการ
                      ควรรับคืนที่หน้ารายการยืมคืนก่อนนำออก
                    </p>
                  ) : null}
                  <div className="danger__act">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setAsking(false)}
                      disabled={saving}
                    >
                      ไม่นำออก
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger"
                      disabled={saving}
                      onClick={() =>
                        run(
                          "นำออก",
                          () => removeMember(member.studentId),
                          `นำ ${member.nickname} ออกแล้ว`,
                        )
                      }
                    >
                      นำออกจากแล็บ
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--danger-quiet"
                  onClick={() => setAsking(true)}
                >
                  นำออกจากแล็บ
                </button>
              )}
            </div>
          ) : null}
        </div>
        {error ? (
          <p className="form__error dialog__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog__foot">
          <button className="btn" type="button" onClick={() => onClose()}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={saving}
            data-state={saving ? "loading" : undefined}
          >
            {creating ? "เพิ่มสมาชิก" : "บันทึก"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
