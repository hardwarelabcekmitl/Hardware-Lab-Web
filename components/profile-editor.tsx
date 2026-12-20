"use client";

import {
  PROFILENAME_MAX,
  PROFILENAME_RE,
  typingProfilename,
} from "@/lib/profilename";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveProfile } from "@/app/(app)/members/actions";
import { Icon } from "@/components/icons";
import { TRACK_GROUPS } from "@/lib/data";
import { MEDIA_BUCKET, MEDIA_PUBLIC_PREFIX } from "@/lib/media";
import {
  LIMITS,
  LINK_KINDS,
  type Profile,
  type ProfileWork,
} from "@/lib/profiles";
import { createSupabaseBrowser } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";

// หน้าต่างแก้โปรไฟล์แบบ CV ของตัวเอง
// ส่วนบน (รูป หัวข้อ เกี่ยวกับ ถนัด ผลงาน ช่องทางติดต่อ) ทุกคนเห็นในหน้าสาธารณะ ส่วนล่าง (สาย ถามได้เรื่อง) เห็นเฉพาะคนในแล็บ
// รูปอัปโหลดลง Supabase Storage ที่ people/<id>/ ทันทีที่เลือก ถ้ากดยกเลิกจะลบรูปที่เพิ่งอัปโหลดทิ้ง
type Draft = Profile & {
  track: string | null;
  consult: string;
  profilename: string; // ชื่อในลิงก์หน้าสาธารณะ /profile/<ชื่อ>
  firstName: string; // ชื่อและนามสกุลของตัวเอง แก้เองได้ (0029) ว่าง = ยังไม่มีในระบบ
  lastName: string;
  namePublic: boolean; // แสดงชื่อและนามสกุลในหน้าสาธารณะ
};
const EMPTY_WORK: ProfileWork = { title: "", detail: "", url: "", year: "" };

export function ProfileEditor({
  personId,
  initial,
  fallbackPhoto,
  onClose,
}: {
  personId: string;
  initial: Draft;
  fallbackPhoto?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [d, setD] = useState<Draft>(initial);
  const [tag, setTag] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // รูปที่อัปโหลดในหน้าต่างนี้แต่ยังไม่บันทึก
  const fresh = useRef<string[]>([]);

  useEffect(() => {
    const el = dlg.current;
    if (!el || el.open) return;
    el.showModal();
    // showModal โฟกัสปุ่มปิดซึ่งเป็นตัวแรก ย้ายไปช่องกรอกแรกแทน จะได้พิมพ์ต่อได้เลย
    el.querySelector<HTMLElement>(
      'input:not([type="file"]):not([type="hidden"]), select, textarea',
    )?.focus();
  }, []);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
    setD((x) => ({ ...x, [k]: v }));
  const setWork = (i: number, patch: Partial<ProfileWork>) =>
    set(
      "works",
      d.works.map((w, k) => (k === i ? { ...w, ...patch } : w)),
    );

  const discardFresh = (keep?: string | null) => {
    const drop = fresh.current.filter(
      (u) =>
        u !== keep && MEDIA_PUBLIC_PREFIX && u.startsWith(MEDIA_PUBLIC_PREFIX),
    );
    fresh.current = [];
    if (drop.length && MEDIA_PUBLIC_PREFIX) {
      const prefix = MEDIA_PUBLIC_PREFIX;
      createSupabaseBrowser()
        .storage.from(MEDIA_BUCKET)
        .remove(drop.map((u) => u.slice(prefix.length)))
        .catch(() => {});
    }
  };

  const cancel = () => {
    discardFresh();
    onClose();
  };

  const pickPhoto = async (f?: File) => {
    if (!f) return;
    setError("");
    setUploading(true);
    try {
      // รูปโปรไฟล์ไม่ต้องใหญ่ ด้านยาว 1200 px พอสำหรับการ์ดและหน้าโปรไฟล์
      const url = await uploadImage(f, `people/${personId}`, 1200);
      fresh.current.push(url);
      set("photo", url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  };

  const addTag = () => {
    const t = tag.trim().slice(0, LIMITS.specialty);
    if (
      t &&
      !d.specialties.includes(t) &&
      d.specialties.length < LIMITS.specialties
    )
      set("specialties", [...d.specialties, t]);
    setTag("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameChanged =
      d.firstName.trim() !== initial.firstName.trim() ||
      d.lastName.trim() !== initial.lastName.trim();
    if (nameChanged && !d.firstName.trim())
      return setError("ใส่ชื่อ หรือกดยกเลิกเพื่อใช้ชื่อเดิม");
    setSaving(true);
    setError("");
    const res = await saveProfile({
      ...d,
      works: d.works.filter((w) => w.title.trim()),
      // ส่งชื่อเฉพาะเมื่อแก้จริง คนที่ไม่ได้แตะช่องชื่อจึงบันทึกได้แม้ยังไม่ได้รัน 0029
      firstName: nameChanged ? d.firstName : undefined,
      lastName: nameChanged ? d.lastName : undefined,
      // เปิดปิดการแสดงได้เมื่อมีชื่อแล้วเท่านั้น
      namePublic: d.firstName.trim() ? d.namePublic : undefined,
    }).catch(() => ({ error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" }));
    setSaving(false);
    if (res.error) return setError(res.error);
    discardFresh(d.photo);
    router.refresh();
    onClose();
  };

  const photo = d.photo ?? fallbackPhoto;

  return (
    <dialog
      className="dialog dialog--wide"
      ref={dlg}
      aria-labelledby="pe-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog__head">
          <h2 id="pe-title">แก้ไขโปรไฟล์</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={cancel}
          >
            <Icon name="x" />
          </button>
        </div>

        <div className="dialog__body pe">
          <div className="pe__group">
            <h3 className="pe__group-title">หน้าโปรไฟล์สาธารณะ</h3>
            <p className="field__help">
              บุคคลทั่วไปเปิดดูได้ ใส่เฉพาะข้อมูลที่ต้องการเปิดเผย
            </p>
          </div>

          <div className="pe__photo">
            <span className="pe__photo-frame">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="รูปโปรไฟล์" />
              ) : (
                <Icon name="user" />
              )}
            </span>
            <div className="pe__photo-act">
              <button
                type="button"
                className="btn"
                onClick={() => file.current?.click()}
                disabled={uploading}
                data-state={uploading ? "loading" : undefined}
              >
                <Icon name="upload" />
                {uploading ? "กำลังอัปโหลด" : "เปลี่ยนรูป"}
              </button>
              {d.photo ? (
                <button
                  type="button"
                  className="more-link"
                  onClick={() => set("photo", null)}
                >
                  ใช้รูปเดิมของแล็บ
                </button>
              ) : null}
              <span className="field__help">
                รูปแนวตั้ง เห็นหน้าชัด ระบบย่อรูปให้ก่อนอัปโหลด
              </span>
            </div>
            <input
              ref={file}
              type="file"
              accept="image/*"
              className="visually-hidden"
              tabIndex={-1}
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
          </div>

          <label className="form__row">
            <span className="form__label">ชื่อโปรไฟล์</span>
            <input
              className="input"
              value={d.profilename}
              maxLength={PROFILENAME_MAX}
              required
              pattern={PROFILENAME_RE.source}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby="pe-name-help"
              onChange={(e) => set("profilename", typingProfilename(e.target.value))}
            />
            <span className="field__help" id="pe-name-help">
              ลิงก์หน้าโปรไฟล์ /profile/{d.profilename || "..."} ใช้ a ถึง z ตัวเลข และ -
            </span>
          </label>

          <label className="form__row">
            <span className="form__label">หัวข้อสั้น ๆ</span>
            <input
              className="input"
              value={d.headline}
              maxLength={LIMITS.headline}
              placeholder="เช่น Embedded และ PCB, ชอบทำบอร์ดเซนเซอร์"
              onChange={(e) => set("headline", e.target.value)}
            />
          </label>

          <label className="form__row">
            <span className="form__label">เกี่ยวกับฉัน</span>
            <textarea
              className="textarea"
              rows={4}
              value={d.about}
              maxLength={LIMITS.about}
              placeholder="ทำอะไรอยู่ สนใจอะไร กำลังหาโอกาสแบบไหน"
              onChange={(e) => set("about", e.target.value)}
            />
            <span className="field__help">
              {d.about.length}/{LIMITS.about}
            </span>
          </label>

          <div className="form__row">
            <span className="form__label" id="pe-tags">
              ความถนัด
            </span>
            {d.specialties.length ? (
              <ul className="chips" aria-labelledby="pe-tags">
                {d.specialties.map((s) => (
                  <li key={s} className="chip pe__tag">
                    {s}
                    <button
                      type="button"
                      className="pe__tag-x"
                      aria-label={`นำ ${s} ออก`}
                      onClick={() =>
                        set(
                          "specialties",
                          d.specialties.filter((x) => x !== s),
                        )
                      }
                    >
                      <Icon name="x" className="icon--sm" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="pe__inline">
              <input
                className="input"
                value={tag}
                maxLength={LIMITS.specialty}
                placeholder="เช่น STM32, KiCad, ESP32 แล้วกด Enter"
                aria-labelledby="pe-tags"
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <button
                type="button"
                className="btn"
                onClick={addTag}
                disabled={
                  !tag.trim() || d.specialties.length >= LIMITS.specialties
                }
              >
                เพิ่ม
              </button>
            </div>
          </div>

          <div className="form__row">
            <span className="form__label">ผลงาน</span>
            <span className="field__help">
              โปรเจกต์ การแข่งขัน งานที่ทำให้ลูกค้า ใส่ลิงก์ GitHub คลิป หรือโพสต์ได้
            </span>
            <ol className="pe__works">
              {d.works.map((w, i) => (
                <li key={i} className="pe__work">
                  <div className="pe__work-top">
                    <input
                      className="input"
                      value={w.title}
                      maxLength={LIMITS.workTitle}
                      placeholder="ชื่อผลงาน"
                      aria-label={`ชื่อผลงานที่ ${i + 1}`}
                      onChange={(e) => setWork(i, { title: e.target.value })}
                    />
                    <input
                      className="input pe__year"
                      value={w.year}
                      maxLength={10}
                      placeholder="ปี"
                      aria-label={`ปีของผลงานที่ ${i + 1}`}
                      onChange={(e) => setWork(i, { year: e.target.value })}
                    />
                    <button
                      type="button"
                      className="ibtn ibtn--plain"
                      aria-label={`ลบผลงานที่ ${i + 1}`}
                      onClick={() =>
                        set(
                          "works",
                          d.works.filter((_, k) => k !== i),
                        )
                      }
                    >
                      <Icon name="x" />
                    </button>
                  </div>
                  <input
                    className="input"
                    type="url"
                    inputMode="url"
                    value={w.url}
                    placeholder="ลิงก์ (ไม่บังคับ)"
                    aria-label={`ลิงก์ของผลงานที่ ${i + 1}`}
                    onChange={(e) => setWork(i, { url: e.target.value })}
                  />
                  <textarea
                    className="textarea"
                    rows={2}
                    value={w.detail}
                    maxLength={LIMITS.workDetail}
                    placeholder="ทำอะไร ใช้อะไร ได้ผลอะไร"
                    aria-label={`รายละเอียดของผลงานที่ ${i + 1}`}
                    onChange={(e) => setWork(i, { detail: e.target.value })}
                  />
                </li>
              ))}
            </ol>
            {d.works.length < LIMITS.works ? (
              <button
                type="button"
                className="btn"
                onClick={() => set("works", [...d.works, EMPTY_WORK])}
              >
                <Icon name="plus" />
                เพิ่มผลงาน
              </button>
            ) : null}
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={d.showCertified}
              onChange={(e) => set("showCertified", e.target.checked)}
            />
            แสดงทักษะที่กรรมการรับรองในหน้าสาธารณะ (แสดงเฉพาะชื่อเรื่องกับระดับ)
          </label>

          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ชื่อ</span>
              <input
                className="input"
                maxLength={60}
                autoComplete="given-name"
                value={d.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">นามสกุล</span>
              <input
                className="input"
                maxLength={60}
                autoComplete="family-name"
                value={d.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </label>
          </div>
          <div className="form__row">
            <span className="field__help">
              สมาชิกที่เข้าสู่ระบบเห็นชื่อและนามสกุลนี้ สะกดผิดแก้ได้ที่นี่
              คนนอกจะเห็นเมื่อเลือกข้อด้านล่าง
            </span>
            <label className="check">
              <input
                type="checkbox"
                checked={d.namePublic}
                disabled={!d.firstName.trim()}
                onChange={(e) => set("namePublic", e.target.checked)}
              />
              แสดงชื่อและนามสกุลในหน้าสาธารณะ
            </label>
          </div>

          <div className="form__row">
            <span className="form__label">ช่องทางติดต่อ</span>
            <div className="pe__links">
              {LINK_KINDS.map((k) => (
                <label key={k.id} className="pe__link">
                  <span className="pe__link-name">
                    <Icon name={k.icon} className="icon--sm" />
                    {k.label}
                  </span>
                  <input
                    className="input"
                    value={d.links[k.id] ?? ""}
                    placeholder={k.placeholder}
                    inputMode={k.id === "email" ? "email" : "url"}
                    onChange={(e) =>
                      set("links", { ...d.links, [k.id]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="pe__group pe__group--lab">
            <h3 className="pe__group-title">ในแล็บ</h3>
            <p className="field__help">เห็นเฉพาะสมาชิกที่เข้าสู่ระบบ</p>
          </div>

          <label className="form__row">
            <span className="form__label">สายที่สนใจ</span>
            <span className="pick">
              <select
                className="select"
                value={d.track ?? ""}
                onChange={(e) => set("track", e.target.value || null)}
              >
                <option value="">ยังไม่เลือก</option>
                {TRACK_GROUPS.map((g) => (
                  <optgroup key={g.name} label={g.name}>
                    {g.tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <Icon name="chevron" />
            </span>
          </label>

          <label className="form__row">
            <span className="form__label">ถามได้เรื่อง</span>
            <input
              className="input"
              value={d.consult}
              maxLength={200}
              placeholder="เช่น บัดกรี SMD, ตั้งค่า STM32CubeIDE, เลือกเซนเซอร์"
              onChange={(e) => set("consult", e.target.value)}
            />
          </label>
        </div>

        {error ? (
          <p className="form__error dialog__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog__foot">
          <button className="btn" type="button" onClick={cancel}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={saving || uploading}
            data-state={saving ? "loading" : undefined}
          >
            {saving ? "กำลังบันทึก" : "บันทึก"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
