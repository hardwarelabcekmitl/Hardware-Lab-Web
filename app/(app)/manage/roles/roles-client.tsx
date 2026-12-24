"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { Thai } from "@/components/thai";
import { CardHead } from "@/components/ui";
import { PERM_NOTE, PERMS, type Perm } from "@/lib/permissions";
import { COMMITTEE_ROLE, MEMBER_ROLE, ROLE_LIMIT, type Role } from "@/lib/role-format";
import { deleteRole, saveRole, setRoleMember } from "./actions";

// หน้าจัดการ role: แต่ละ role เป็นการ์ดหนึ่งใบ บอกสิทธิ์และสมาชิกใน role แบบย่อ
// สร้างและแก้ชื่อ คำอธิบาย สิทธิ์ และสมาชิก ในหน้าต่างซ้อน สมาชิกที่เพิ่มหรือนำออกมีผลเมื่อกดบันทึก
const PERM_LIST = Object.entries(PERMS) as [Perm, string][];

export function RolesClient({ roles, dbError }: { roles: Role[]; dbError?: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>Role และสิทธิ์</h1>
            <p className="lede">
              กรรมการและสมาชิกเป็น role พื้นฐาน สร้าง role อื่นเพื่อให้สิทธิ์บางอย่างกับสมาชิกบางคน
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
          สร้าง role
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

      {roles.length ? (
        roles.map((r) => (
          <RoleCard key={r.key} role={r} onEdit={() => setEditing(r)} />
        ))
      ) : !dbError ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มี role</h3>
            <p>
              role ใช้ให้สิทธิ์สมาชิกที่ไม่ใช่กรรมการ เช่น เข้าหน้าจัดการแล็บ เริ่มได้ที่ปุ่ม สร้าง role
            </p>
          </div>
        </section>
      ) : null}

      {editing ? (
        <RoleForm
          key={editing === "new" ? "new" : editing.key}
          role={editing === "new" ? null : editing}
          onClose={(msg, err) => {
            setEditing(null);
            setError(err ?? "");
            if (msg) setDone(msg);
            // บันทึกบางส่วนสำเร็จก็ต้องโหลดใหม่ เช่น บันทึกชื่อแล้วแต่เพิ่มสมาชิกบางคนไม่สำเร็จ
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function RoleCard({ role, onEdit }: { role: Role; onEdit: () => void }) {
  const { members } = useRoster();
  const isCommitteeRole = role.key === COMMITTEE_ROLE;
  const isMemberRole = role.key === MEMBER_ROLE;
  const byId = new Map(members.map((m) => [m.id, m]));
  const titleId = `role-${role.key}`;

  return (
    <section className="card" aria-labelledby={titleId}>
      <CardHead title={role.name} id={titleId}>
        <span className="count">{isMemberRole ? members.length : role.members.length}</span>
        <button type="button" className="btn" onClick={onEdit}>
          <Icon name="pencil" />
          แก้ไข
        </button>
      </CardHead>
      {role.description ? <p className="lede">{role.description}</p> : null}

      <div className="role-block">
        <p className="role-block__label">สิทธิ์</p>
        {isCommitteeRole ? (
          <div className="chips">
            <span className="chip chip--teach">ทุกสิทธิ์ รวมถึงจัดการ role</span>
          </div>
        ) : role.perms.length ? (
          <div className="chips">
            {role.perms.map((p) => (
              <span key={p} className="chip chip--teach">
                {PERMS[p as Perm] ?? p}
              </span>
            ))}
          </div>
        ) : (
          <p className="dash">ยังไม่ได้เลือกสิทธิ์</p>
        )}
      </div>

      <div className="role-block">
        <p className="role-block__label">สมาชิก</p>
        {isMemberRole ? (
          <p className="dash">
            <Thai>ทุกคนในรายชื่อ ได้สิทธิ์ของ role นี้ทันที</Thai>
          </p>
        ) : role.members.length ? (
          <div className="chips">
            {role.members.map((rm) => {
              const m = byId.get(rm.id);
              return m ? (
                <Link key={rm.id} href={`/members/${m.id}`} className="chip chip--link">
                  {m.nick}
                </Link>
              ) : (
                <span key={rm.id} className="chip">
                  สมาชิกที่ไม่อยู่ในรายชื่อ
                </span>
              );
            })}
          </div>
        ) : (
          <p className="dash">ยังไม่มีสมาชิก เพิ่มได้ที่ปุ่ม แก้ไข</p>
        )}
      </div>
    </section>
  );
}

// สมาชิกใน role ในหน้าต่างแก้ไข: แถวพร้อมปุ่มนำออก และช่องเลือกเพื่อเพิ่ม
function RoleMembersField({
  role,
  ids,
  setIds,
}: {
  role: Role | null;
  ids: string[];
  setIds: (fn: (x: string[]) => string[]) => void;
}) {
  const { members, meId } = useRoster();
  const [pick, setPick] = useState("");
  const isCommitteeRole = role?.key === COMMITTEE_ROLE;
  const byId = new Map(members.map((m) => [m.id, m]));
  const inRole = new Set(ids);
  const choices = members
    .filter((m) => !inRole.has(m.id))
    .sort((a, b) => a.nick.localeCompare(b.nick, "th"));
  const lockReason = (id: string) =>
    !isCommitteeRole
      ? ""
      : id === meId && role?.members.some((x) => x.id === id)
        ? "นำตัวเองออกจากกรรมการไม่ได้ ให้กรรมการคนอื่นทำ"
        : ids.length <= 1
          ? "ต้องมีกรรมการอย่างน้อยหนึ่งคน"
          : "";

  return (
    <fieldset className="mf__set">
      <legend className="form__label">สมาชิก ({ids.length})</legend>
      {ids.length ? (
        <ul className="role-people">
          {ids.map((id) => {
            const m = byId.get(id);
            const nick = m?.nick ?? "สมาชิกที่ไม่อยู่ในรายชื่อ";
            const lock = lockReason(id);
            return (
              <li key={id} className="role-person">
                <span className="role-person__name" title={m?.year}>
                  {nick}
                </span>
                <button
                  type="button"
                  className="ibtn ibtn--plain"
                  aria-label={`นำ ${nick} ออกจาก role`}
                  disabled={Boolean(lock)}
                  title={lock || undefined}
                  onClick={() => setIds((x) => x.filter((v) => v !== id))}
                >
                  <Icon name="x" className="icon--sm" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dash">ยังไม่มีสมาชิกใน role นี้</p>
      )}
      <div className="role-add">
        <label className="pick">
          <span className="visually-hidden">เลือกสมาชิกที่จะเพิ่มเข้า role</span>
          <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">เลือกสมาชิก</option>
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
          disabled={!pick}
          onClick={() => {
            setIds((x) => [...x, pick]);
            setPick("");
          }}
        >
          <Icon name="plus" />
          เพิ่ม
        </button>
      </div>
    </fieldset>
  );
}

function RoleForm({
  role,
  onClose,
}: {
  role: Role | null;
  onClose: (done?: string, error?: string) => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const creating = !role;
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [perms, setPerms] = useState<string[]>(role?.perms ?? []);
  const [ids, setIds] = useState<string[]>(role?.members.map((m) => m.id) ?? []);
  const isMemberRole = role?.key === MEMBER_ROLE;
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const el = dlg.current;
    if (!el || el.open) return;
    el.showModal();
    el.querySelector<HTMLElement>("input")?.focus();
  }, []);

  const run = async (what: string, fn: () => Promise<{ error?: string; partial?: boolean }>, ok: string) => {
    setSaving(true);
    setError("");
    const res: { error?: string; partial?: boolean } = await fn().catch(() => ({
      error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
    }));
    setSaving(false);
    if (res.partial) return;
    if (res.error) return setError(res.error);
    onClose(ok);
  };

  return (
    <dialog
      className="dialog"
      ref={dlg}
      aria-labelledby="rf-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("บันทึก", async () => {
            const saved = await saveRole({ key: role?.key, name, description, perms });
            if (saved.error || !saved.key) return saved;
            // เพิ่มก่อนนำออก เพื่อไม่ให้ role กรรมการว่างระหว่างทาง
            const before = new Set(role?.members.map((m) => m.id) ?? []);
            const after = new Set(ids);
            const changes = [
              ...ids.filter((id) => !before.has(id)).map((id) => [id, true] as const),
              ...[...before].filter((id) => !after.has(id)).map((id) => [id, false] as const),
            ];
            for (const [id, add] of changes) {
              const res = await setRoleMember(saved.key, id, add);
              // role บันทึกแล้ว ปิดหน้าต่างและแจ้งบนหน้า เพื่อไม่ให้กดบันทึกซ้ำแล้วสร้าง role ซ้ำ
              if (res.error) {
                onClose(undefined, `บันทึก role แล้ว แต่ปรับสมาชิกไม่ครบ: ${res.error}`);
                return { error: "" , partial: true };
              }
            }
            return {};
          }, creating ? `สร้าง ${name.trim()} แล้ว` : `บันทึก ${name.trim()} แล้ว`);
        }}
      >
        <div className="dialog__head">
          <h2 id="rf-title">{creating ? "สร้าง role" : `แก้ไข ${role.name}`}</h2>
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
          <label className="form__row">
            <span className="form__label">ชื่อ role</span>
            <input
              className="input"
              required
              maxLength={ROLE_LIMIT.name}
              value={name}
              placeholder="เช่น ผู้ช่วยกรรมการ"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="form__row">
            <span className="form__label">คำอธิบาย (ไม่บังคับ)</span>
            <textarea
              className="textarea"
              rows={2}
              maxLength={ROLE_LIMIT.description}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          {role?.key === COMMITTEE_ROLE ? (
            <p className="field__help">role กรรมการมีทุกสิทธิ์เสมอ เปลี่ยนสิทธิ์ไม่ได้</p>
          ) : (
          <fieldset className="mf__set">
            <legend className="form__label">สิทธิ์</legend>
            <div className="perm-list">
              {PERM_LIST.map(([p, label]) => (
                <label key={p} className="perm-opt">
                  <input
                    type="checkbox"
                    checked={perms.includes(p)}
                    onChange={(e) =>
                      setPerms((x) =>
                        e.target.checked ? [...x, p] : x.filter((v) => v !== p),
                      )
                    }
                  />
                  <span>
                    {label}
                    {PERM_NOTE[p] ? <small className="field__help">{PERM_NOTE[p]}</small> : null}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          )}

          {isMemberRole ? (
            <p className="field__help">สมาชิกทุกคนในรายชื่ออยู่ใน role นี้อัตโนมัติ</p>
          ) : (
            <RoleMembersField role={role} ids={ids} setIds={setIds} />
          )}

          {!creating && !role.builtin ? (
            <div className="danger">
              {asking ? (
                <>
                  <p>
                    <strong>ลบ {role.name}?</strong> สมาชิก {role.members.length} คนใน role
                    นี้จะเสียสิทธิ์ของ role นี้ทันที
                  </p>
                  <div className="danger__act">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setAsking(false)}
                      disabled={saving}
                    >
                      ไม่ลบ
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger"
                      disabled={saving}
                      onClick={() => run("ลบ", () => deleteRole(role.key), `ลบ ${role.name} แล้ว`)}
                    >
                      ลบ role
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--danger-quiet"
                  onClick={() => setAsking(true)}
                >
                  ลบ role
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
            {creating ? "สร้าง role" : "บันทึก"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
