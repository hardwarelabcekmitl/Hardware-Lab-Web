"use client";

import Link from "next/link";
import { ProofLink } from "@/components/evidence-proof";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import {
  Avatar,
  CardHead,
  LevelPill,
  PersonRow,
  Ring,
  levelIcon,
} from "@/components/ui";
import { useRouter } from "next/navigation";
import { useRoster } from "@/components/roster";
import { PhotoZoom } from "@/components/photo-zoom";
import { LEVELS, type Level, type Member, type Skill } from "@/lib/data";
import { adminSetSkill, saveSkills } from "../actions";
import { ProfileEditor } from "@/components/profile-editor";
import { ProfileBody, ProfileLinks } from "@/components/profile-view";
import { EMPTY_PROFILE, hasProfile, type Profile } from "@/lib/profiles";
import {
  EVIDENCE_LEVEL,
  targetHref,
  targetLabel,
  type Evidence,
} from "@/lib/evidence-format";
import {
  basicsOf,
  specialsOf,
  byNick,
  level,
  skillById,
  trackName,
  verifiedState,
} from "@/lib/derive";
import type { SkillHistory } from "@/lib/skill-log";
import { certifyInPerson } from "@/app/(app)/evidence-actions";

type Draft = { skills: Record<string, Level>; want: string[] };
// ที่มาของการเปลี่ยนระดับ ตามช่อง source ของตาราง skill_log
const SOURCE: Record<SkillHistory["source"], string> = {
  self: "สมาชิกแก้เอง",
  session: "เช็กชื่อรอบสอน",
  review: "ผลงานผ่านการตรวจ",
  admin: "กรรมการปรับ",
  start: "ค่าตั้งต้น",
};

// โปรไฟล์ทักษะของสมาชิกหนึ่งคน เจ้าของโปรไฟล์แก้ไขทักษะได้
// บันทึกลงตาราง member_skills ผ่าน app/(app)/members/actions.ts
export function MemberProfile({
  member,
  mine,
  autoEdit,
  profile = EMPTY_PROFILE,
  cardPhoto,
  evidence = [],
  isPublic = true,
  autoProfile = false,
  committee = false,
  history = [],
}: {
  member: Member;
  mine: boolean;
  autoEdit: boolean;
  profile?: Profile;
  cardPhoto?: string; // รูปเดิมของการ์ดในหน้าสาธารณะ ใช้เมื่อเจ้าของยังไม่อัปโหลดรูปเอง
  evidence?: Evidence[]; // ผลงานที่ส่งให้กรรมการ คนอื่นเห็นเฉพาะที่ผ่าน (กฎของตาราง)
  isPublic?: boolean; // การ์ดแสดงในหน้าสาธารณะไหม กรรมการเป็นคนตั้ง
  autoProfile?: boolean; // เปิดหน้าต่างแก้โปรไฟล์ทันที (/members/<id>?profile=1)
  committee?: boolean; // คนที่ดูอยู่เป็นกรรมการ: รับรองและปรับระดับของสมาชิกคนนี้ได้
  history?: (SkillHistory & { when: string })[]; // ประวัติการเปลี่ยนระดับล่าสุด (กรรมการและเจ้าของเห็น)
}) {
  const catalog = useCatalog();
  const { skills: allSkills } = catalog;
  const BASICS = basicsOf(allSkills);
  const SPECIALS = specialsOf(allSkills);
  const certified = evidence.filter((e) => e.status === "approved");
  const waitingCount = evidence.filter((e) => e.status === "pending").length;
  const [editingProfile, setEditingProfile] = useState(autoProfile);
  const [skills, setSkills] = useState<Record<string, Level>>(member.skills);
  const [want, setWant] = useState<string[]>(member.want);
  const [draft, setDraft] = useState<Draft | null>(() =>
    autoEdit ? { skills: { ...member.skills }, want: [...member.want] } : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { members } = useRoster();
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const editBtn = useRef<HTMLButtonElement>(null);

  const current: Member = { ...member, skills, want };
  const wanted = want
    .map((id) => skillById(allSkills, id))
    .filter((s): s is Skill => Boolean(s));
  const done = BASICS.filter((s) => level(current, s.id) >= 2).length;
  const count = (lv: Level) =>
    allSkills.filter((s) => level(current, s.id) === lv).length;

  // เปิดและปิด <dialog> ตาม state ปิดได้จากกากบาท ยกเลิก หรือ Esc เท่านั้น คลิกนอกหน้าต่างไม่ปิด กันของที่แก้หาย
  useEffect(() => {
    const el = dlg.current;
    if (!el) return;
    if (draft && !el.open) el.showModal();
    if (!draft && el.open) el.close();
  }, [draft]);

  const close = () => {
    setDraft(null);
    editBtn.current?.focus();
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setSaveError("");
    const next = Object.fromEntries(
      Object.entries(draft.skills).filter(([, lv]) => lv > 0),
    ) as Record<string, Level>;
    saveSkills({ skills: next, want: draft.want })
      .then((res) => {
        if (res.error) return setSaveError(res.error);
        setSkills(next);
        setWant(draft.want);
        close();
        // ให้หน้าอื่น (รายชื่อ หน้าแรก) เห็นค่าที่เพิ่งบันทึก
        router.refresh();
      })
      .catch(() => setSaveError("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง"))
      .finally(() => setSaving(false));
  };

  const skillCard = (title: string, list: Skill[]) => (
    <section className="card">
      <CardHead title={title}>
        <span className="count">{list.length}</span>
      </CardHead>
      <ul className="skills">
        {list.map((s) => (
          <li key={s.id} className="skill">
            <span className="skill__id">
              <Link className="skill__link" href={`/skills/${s.id}`}>
                {s.name}
                <Icon name="arrow" className="icon--sm" />
              </Link>
              {member.notes?.[s.id] ? (
                <span className="skill__note">{member.notes[s.id]}</span>
              ) : null}
            </span>
            <span className="skill__end">
              {want.includes(s.id) && (
                <span
                  className="wantmark"
                  role="img"
                  aria-label="อยากเรียน"
                  title="อยากเรียน"
                >
                  <Icon name="heart" className="icon--sm" />
                </span>
              )}
              <LevelPill
                lv={level(current, s.id)}
                verified={verifiedState(current, s.id)}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
  const stat = (lv: Level) => (
    <li className="stat">
      <span className={lv === 3 ? "stat__ico stat__ico--teach" : "stat__ico"}>
        <Icon name={levelIcon(lv)} />
      </span>
      <span className="stat__txt">
        <b className="stat__n">{count(lv)}</b>
        <span className="stat__l">{LEVELS[lv]}</span>
      </span>
    </li>
  );
  const editRow = (s: Skill, d: Draft) => (
    <div key={s.id} className="edit-row" role="group" aria-label={s.name}>
      <span className="edit-row__name">{s.name}</span>
      <div className="edit-row__controls">
        <span className="seg">
          {LEVELS.map((label, i) => (
            <label key={label} className="seg__opt">
              <input
                type="radio"
                name={`lv-${s.id}`}
                // ระดับที่สูงกว่าที่กรรมการปรับไว้ เลือกไม่ได้จนกว่าจะส่งผลงานผ่าน
                disabled={i > (member.caps?.[s.id] ?? 3)}
                checked={(d.skills[s.id] ?? 0) === i}
                onChange={() =>
                  setDraft({
                    ...d,
                    skills: { ...d.skills, [s.id]: i as Level },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </span>
        <label className="check">
          <input
            type="checkbox"
            checked={d.want.includes(s.id)}
            onChange={(e) =>
              setDraft({
                ...d,
                want: e.target.checked
                  ? [...d.want, s.id]
                  : d.want.filter((id) => id !== s.id),
              })
            }
          />
          อยากเรียน
        </label>
      </div>
      {member.caps?.[s.id] !== undefined && member.caps[s.id] < 3 ? (
        <p className="edit-row__cap">
          กรรมการปรับระดับไว้ที่ {LEVELS[member.caps[s.id]]}{" "}
          ส่งผลงานหรือขอตรวจต่อหน้าที่หน้าของทักษะนี้เพื่อปรับขึ้น
        </p>
      ) : null}
    </div>
  );

  return (
    <>
      <div className="stack">
        <section className="card hero">
          <div className="hero__id">
            <PhotoZoom src={member.image} label={`รูปของ${member.nick}`}>
              <Avatar member={member} large />
            </PhotoZoom>
            <div>
              <h1>{member.nick}</h1>
              {member.fullName ? (
                <p className="realname">{member.fullName}</p>
              ) : null}
              {profile.headline ? (
                <p className="lede">{profile.headline}</p>
              ) : null}
              <div className="chips">
                <span className="chip">{member.year}</span>
                {member.track ? (
                  <Link
                    className="chip chip--link"
                    href={`/tracks/${member.track}`}
                  >
                    {trackName(member.track)}
                  </Link>
                ) : mine ? (
                  // สายที่ยังไม่เลือกแสดงเฉพาะในหน้าของเจ้าของเอง พร้อมทางไปเลือก หน้าของคนอื่นเว้นว่างไว้
                  <Link className="chip chip--link" href="/tracks">
                    เลือกสายที่สนใจ
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
          <Ring n={done} total={BASICS.length} label="พื้นฐาน" />
          {mine && (
            <button
              className="btn btn--primary"
              type="button"
              ref={editBtn}
              onClick={() =>
                setDraft({ skills: { ...skills }, want: [...want] })
              }
            >
              <Icon name="pencil" />
              แก้ไขทักษะ
            </button>
          )}
        </section>

        <section className="card" aria-labelledby="cv-title">
          <CardHead title="โปรไฟล์" id="cv-title">
            <span className="cv-head-acts">
              {isPublic ? (
                <Link className="more-link" href={`/profile/${member.slug}`}>
                  <Icon name="globe" className="icon--sm" />
                  ดูหน้าสาธารณะ
                </Link>
              ) : (
                <span className="hint">ซ่อนจากหน้าสาธารณะ เห็นเฉพาะสมาชิก</span>
              )}
              {mine ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditingProfile(true)}
                >
                  <Icon name="pencil" />
                  แก้ไขโปรไฟล์
                </button>
              ) : null}
            </span>
          </CardHead>
          <ProfileLinks profile={profile} />
          <ProfileBody
            profile={profile}
            emptyText={
              hasProfile(profile)
                ? undefined
                : mine
                  ? "ยังไม่ได้เขียนโปรไฟล์ ใส่ความถนัด ผลงาน และช่องทางติดต่อ เพื่อให้บุคคลภายนอกเห็นในหน้าสาธารณะ"
                  : `${member.nick}ยังไม่ได้เขียนโปรไฟล์`
            }
          />
        </section>

        <section className="card" aria-labelledby="cert-title">
          <CardHead title="กรรมการรับรองแล้ว" id="cert-title">
            <span className="count">{certified.length}</span>
          </CardHead>
          {certified.length ? (
            <ul className="cert-list">
              {certified.map((e) => (
                <li key={e.id} className="cert">
                  <Icon name="check" className="icon--sm" />
                  <Link href={targetHref(e.target)} className="cert__name">
                    {targetLabel(catalog, e.target)}
                  </Link>
                  <span className="cert__level">{EVIDENCE_LEVEL[e.level]}</span>
                  <ProofLink e={e} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash">
              {mine
                ? "ยังไม่มี ส่งผลงานได้จากแผนที่ทักษะของสาย หรือจากหน้าพื้นฐาน"
                : "ยังไม่มีทักษะที่กรรมการรับรอง"}
            </p>
          )}
          {mine && waitingCount ? (
            <p className="hint">รอกรรมการตรวจอีก {waitingCount} ชิ้น</p>
          ) : null}
        </section>

        <div className="trio">
          <section className="card">
            <CardHead title="ถามได้เรื่อง" />
            <p>{member.consult || <span className="dash">ยังไม่ได้ใส่</span>}</p>
          </section>
          <section className="card">
            <CardHead title="ทักษะ" />
            <ul className="stats">
              {stat(3)}
              {stat(2)}
              {stat(1)}
            </ul>
          </section>
          <section className="card">
            <CardHead title="อยากเรียน" />
            {wanted.length ? (
              <div className="chips">
                {wanted.map((s) => (
                  <span key={s.id} className="chip chip--want">
                    <Icon name="heart" className="icon--sm" />
                    {s.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="dash">ยังไม่ได้เลือก</p>
            )}
          </section>
        </div>

        <div className="duo">
          {skillCard("พื้นฐาน", BASICS)}
          {skillCard("เฉพาะทาง", SPECIALS)}
        </div>

        {committee && !mine ? (
          <SkillAdmin member={current} skills={allSkills} />
        ) : null}

        {history.length ? (
          <section className="card" aria-labelledby="hist-title">
            <CardHead title="ประวัติระดับทักษะล่าสุด" id="hist-title" />
            <ul className="hist">
              {history.map((h, i) => (
                <li key={i} className="hist__row">
                  <span className="hist__when">{h.when}</span>
                  <span className="hist__what">
                    {skillById(allSkills, h.skill)?.name ?? h.skill}:{" "}
                    {LEVELS[h.prev as Level]} เป็น {LEVELS[h.level as Level]}
                  </span>
                  <span className="hist__by">
                    {SOURCE[h.source]}
                    {h.by
                      ? ` โดย ${members.find((m) => m.id === h.by)?.nick ?? "กรรมการ"}`
                      : ""}
                  </span>
                  {h.note ? <span className="hist__note">{h.note}</span> : null}
                </li>
              ))}
            </ul>
            <p className="hint">เห็นเฉพาะกรรมการและเจ้าของโปรไฟล์</p>
          </section>
        ) : null}
      </div>

      <aside className="card side" aria-labelledby="match-title">
        <CardHead title="สมาชิกที่สอนได้" id="match-title" />
        {wanted.length === 0 && (
          <p className="side__none">
            {mine
              ? "ยังไม่ได้เลือกเรื่องที่อยากเรียน เพิ่มได้ที่ปุ่มแก้ไขทักษะ"
              : `${member.nick}ยังไม่ได้เลือกเรื่องที่อยากเรียน`}
          </p>
        )}
        {wanted.map((s) => {
          const people = members
            .filter((x) => x.id !== member.id && level(x, s.id) === 3)
            .sort(byNick);
          return (
            <div key={s.id} className="side__group">
              <h3>
                <span className="chip chip--want">
                  <Icon name="heart" className="icon--sm" />
                  {s.name}
                </span>
              </h3>
              {people.length ? (
                <ul className="people">
                  {people.map((p) => (
                    <PersonRow key={p.id} member={p} />
                  ))}
                </ul>
              ) : (
                <p className="side__none">ยังไม่มีสมาชิกที่สอนเรื่องนี้ได้</p>
              )}
            </div>
          );
        })}
      </aside>

      {editingProfile ? (
        <ProfileEditor
          personId={member.id}
          initial={{
            ...profile,
            track: member.track,
            consult: member.consult,
            profilename: member.slug,
            firstName: member.firstName ?? "",
            lastName: member.lastName ?? "",
            namePublic: member.namePublic === true,
          }}
          fallbackPhoto={cardPhoto}
          onClose={() => setEditingProfile(false)}
        />
      ) : null}

      <dialog
        className="dialog"
        ref={dlg}
        aria-labelledby="edit-title"
        onClose={() => setDraft(null)}
      >
        <form onSubmit={save}>
          <div className="dialog__head">
            <h2 id="edit-title">แก้ไขทักษะ</h2>
            <button
              className="ibtn ibtn--plain"
              type="button"
              aria-label="ปิดโดยไม่บันทึก"
              onClick={close}
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="dialog__body">
            {draft && (
              <>
                <p className="dialog__group">พื้นฐาน</p>
                {BASICS.map((s) => editRow(s, draft))}
                <p className="dialog__group">เฉพาะทาง</p>
                {SPECIALS.map((s) => editRow(s, draft))}
              </>
            )}
          </div>
          {saveError ? (
            <p className="form__error" role="alert">
              {saveError}
            </p>
          ) : null}
          <div className="dialog__foot">
            <button className="btn" type="button" onClick={close}>
              ยกเลิก
            </button>
            <button
              className="btn btn--primary"
              type="submit"
              disabled={saving}
              data-state={saving ? "loading" : undefined}
            >
              {saving ? "กำลังบันทึก" : "บันทึก"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

// กรรมการจัดการระดับทักษะของสมาชิกคนนี้ สองทาง:
// รับรองหลังตรวจ = ดูสมาชิกทำแล้วผ่าน ได้เครื่องหมายรับรอง (บันทึกเป็นหลักฐานชนิดตรวจต่อหน้า)
// ปรับระดับ = ระดับที่ระบุเองไม่ตรงกับที่เห็น ต้องใส่เหตุผล ระดับที่ตั้งเป็นเพดานจนกว่าจะส่งผลงานผ่าน
function SkillAdmin({ member, skills }: { member: Member; skills: Skill[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"certify" | "adjust">("certify");
  const [skill, setSkill] = useState("");
  const [lv, setLv] = useState<Level>(2);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);
  const levels: Level[] = mode === "certify" ? [2, 3] : [0, 1, 2, 3];
  const picked = levels.includes(lv) ? lv : levels[0];
  const name = skills.find((s) => s.id === skill)?.name ?? "";

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError("");
    setSaved("");
    (mode === "certify"
      ? certifyInPerson({
          person: member.id,
          target: `skill:${skill}`,
          level: picked,
          note,
        })
      : adminSetSkill({
          person: member.id,
          skill,
          level: picked,
          reason: note,
        })
    )
      .then((res) => {
        if (res.error) return setError(res.error);
        setSaved(
          mode === "certify"
            ? `รับรอง ${name} ระดับ${LEVELS[picked]}แล้ว`
            : `ปรับ ${name} เป็น${LEVELS[picked]}แล้ว`,
        );
        setNote("");
        router.refresh();
      })
      .catch(() =>
        setError(
          `${mode === "certify" ? "รับรอง" : "ปรับระดับ"}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
        ),
      )
      .finally(() => setPending(false));
  };

  return (
    <section className="card" aria-labelledby="skadmin-title">
      <CardHead title={`จัดการระดับทักษะของ ${member.nick}`} id="skadmin-title" />
      <form className="rv-form" onSubmit={send}>
        <div className="form__row rv-form__note">
          <div className="seg" role="radiogroup" aria-label="สิ่งที่จะทำ">
            {(
              [
                ["certify", "รับรองหลังตรวจ"],
                ["adjust", "ปรับระดับ"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="seg__opt">
                <input
                  type="radio"
                  name="skadmin-mode"
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <span className="field__help">
            {mode === "certify"
              ? "ใช้เมื่อดูสมาชิกทำจริงแล้วผ่านเกณฑ์ ระดับจะได้เครื่องหมายรับรองแล้ว"
              : "ใช้เมื่อระดับที่ระบุเองไม่ตรงกับที่เห็น สมาชิกจะตั้งระดับเกินนี้เองไม่ได้ จนกว่าจะส่งผลงานผ่าน"}
          </span>
        </div>
        <label className="form__row">
          <span className="form__label">ทักษะ</span>
          <span className="pick">
            <select
              className="select"
              required
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
            >
              <option value="">เลือกทักษะ</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (ตอนนี้ {LEVELS[level(member, s.id)]})
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </span>
        </label>
        <div className="form__row">
          <span className="form__label">ระดับ</span>
          <div className="seg" role="radiogroup" aria-label="ระดับ">
            {levels.map((x) => (
              <label key={x} className="seg__opt">
                <input
                  type="radio"
                  name="skadmin-level"
                  checked={picked === x}
                  onChange={() => setLv(x)}
                />
                <span>{LEVELS[x]}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="form__row rv-form__note">
          <span className="form__label">
            {mode === "certify" ? "บันทึกสั้น ๆ (ไม่บังคับ)" : "เหตุผล (ต้องใส่)"}
          </span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={300}
            required={mode === "adjust"}
            value={note}
            placeholder={
              mode === "certify"
                ? "ดูอะไร ที่ไหน ผลเป็นอย่างไร"
                : "เห็นอะไร จึงปรับระดับ สมาชิกจะเห็นข้อความนี้"
            }
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {error ? (
          <p className="form__error rv-form__note" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="form__ok rv-form__note" role="status">
            {saved}
          </p>
        ) : null}
        <div className="rv__acts rv-form__note">
          <button
            type="submit"
            className="btn btn--soft"
            disabled={pending}
            data-state={pending ? "loading" : undefined}
          >
            {mode === "certify" ? "รับรอง" : "ปรับระดับ"}
          </button>
        </div>
      </form>
    </section>
  );
}
