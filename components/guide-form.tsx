"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  deleteGuide,
  saveGuide,
  type GuideInput,
} from "@/app/(app)/guides/actions";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import { RichText } from "@/components/rich-text";
import { useRoster } from "@/components/roster";
import { CardHead } from "@/components/ui";
import { TRACK_GROUPS } from "@/lib/data";
import {
  GUIDE_KIND,
  GUIDE_KIND_NOTE,
  GUIDE_LIMITS as L,
  GUIDE_TEMPLATE,
  type Guide,
  type GuideKind,
} from "@/lib/guide-format";
import { uploadImage } from "@/lib/upload";

const KINDS = Object.keys(GUIDE_KIND) as GuideKind[];

// ฟอร์มเขียนและแก้คู่มือ เป็นหน้าเต็ม (ไม่ใช่หน้าต่าง) เพราะเนื้อหายาว
// guide = แก้ของเดิม ไม่ใส่ = เขียนใหม่ โดย start กำหนดชนิดและเรื่องที่เกี่ยวข้องตั้งต้นได้
export function GuideForm({
  guide,
  start,
  committee,
  projects,
}: {
  guide?: Guide;
  start?: { kind?: GuideKind; about?: string };
  committee: boolean;
  projects: { id: number; title: string }[];
}) {
  const router = useRouter();
  const catalog = useCatalog();
  const { meId } = useRoster();
  const area = useRef<HTMLTextAreaElement>(null);
  const firstKind = guide?.kind ?? start?.kind ?? "howto";
  const [f, setF] = useState<GuideInput>({
    title: guide?.title ?? "",
    kind: firstKind,
    committeeOnly: guide?.audience === "committee",
    about: guide?.about ?? start?.about ?? "",
    summary: guide?.summary ?? "",
    body: guide?.body ?? GUIDE_TEMPLATE[firstKind],
  });
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, begin] = useTransition();
  const set = <K extends keyof GuideInput>(k: K, v: GuideInput[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  // เปลี่ยนชนิดตอนยังไม่ได้เขียนอะไร (เนื้อหายังเป็นโครงตั้งต้น) ให้เปลี่ยนโครงตาม
  const pickKind = (kind: GuideKind) =>
    setF((x) => ({
      ...x,
      kind,
      body:
        !x.body.trim() || KINDS.some((k) => GUIDE_TEMPLATE[k] === x.body)
          ? GUIDE_TEMPLATE[kind]
          : x.body,
    }));

  // แทรกข้อความตรงตำแหน่งเคอร์เซอร์ ขึ้นบรรทัดใหม่ให้ถ้ายังไม่ได้อยู่ต้นบรรทัด
  const insert = (piece: string) => {
    const el = area.current;
    const at = el ? el.selectionStart : f.body.length;
    const before = f.body.slice(0, at);
    const lead = before && !before.endsWith("\n") ? "\n" : "";
    set("body", `${before}${lead}${piece}\n${f.body.slice(at)}`);
  };

  const addImage = async (file: File | undefined) => {
    if (!file || !meId) return;
    setError("");
    setUploading(true);
    try {
      const url = await uploadImage(file, `people/${meId}/guides`, 1600);
      insert(`![คำอธิบายรูป](${url})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    begin(async () => {
      setError("");
      const res = await saveGuide(guide?.id ?? null, f).catch(() => ({
        error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
        id: undefined,
      }));
      if (res.error || !res.id) return setError(res.error ?? "บันทึกไม่สำเร็จ");
      router.push(`/guides/${res.id}`);
      router.refresh();
    });
  };

  const remove = () =>
    begin(async () => {
      if (!guide) return;
      const res = await deleteGuide(guide.id);
      if (res.error) return setError(res.error);
      router.push("/guides");
      router.refresh();
    });

  const kinds = KINDS.filter((k) => k !== "handbook" || committee);
  const back = guide ? `/guides/${guide.id}` : "/guides";

  return (
    <form className="stack stack--full" onSubmit={save}>
      <section className="card hero">
        <div className="hero__id">
          <div>
            <p className="hint">
              <Link href={back}>{guide ? guide.title : "คู่มือ"}</Link>
            </p>
            <h1>{guide ? "แก้ไขคู่มือ" : "เขียนคู่มือ"}</h1>
          </div>
        </div>
        <Link className="btn" href={back}>
          ยกเลิก
        </Link>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={pending || uploading}
          data-state={pending ? "loading" : undefined}
        >
          <Icon name="check" />
          บันทึก
        </button>
      </section>

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card form">
        <label className="form__row">
          <span className="form__label">ชื่อคู่มือ</span>
          <input
            className="input"
            required
            minLength={3}
            maxLength={L.title}
            value={f.title}
            placeholder="เช่น ตั้งค่า STM32CubeIDE ครั้งแรก"
            onChange={(e) => set("title", e.target.value)}
          />
        </label>

        <div className="form__row">
          <span className="form__label">ชนิด</span>
          <div className="seg" role="radiogroup" aria-label="ชนิดของคู่มือ">
            {kinds.map((k) => (
              <label key={k} className="seg__opt">
                <input
                  type="radio"
                  name="guide-kind"
                  checked={f.kind === k}
                  onChange={() => pickKind(k)}
                />
                <span>{GUIDE_KIND[k]}</span>
              </label>
            ))}
          </div>
          <span className="field__help">
            {GUIDE_KIND_NOTE[f.kind as GuideKind]}
          </span>
        </div>

        <div className="form__two">
          <label className="form__row">
            <span className="form__label">เกี่ยวกับ (ไม่บังคับ)</span>
            <span className="pick">
              <select
                className="select"
                value={f.about}
                onChange={(e) => set("about", e.target.value)}
              >
                <option value="">ไม่ระบุ</option>
                <optgroup label="ทักษะ">
                  {catalog.skills.map((s) => (
                    <option key={s.id} value={`skill:${s.id}`}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
                {TRACK_GROUPS.map((g) => (
                  <optgroup key={g.name} label={`สาย ${g.name}`}>
                    {g.tracks.map((t) => (
                      <option key={t.id} value={`track:${t.id}`}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {projects.length ? (
                  <optgroup label="งานของแล็บ">
                    {projects.map((p) => (
                      <option key={p.id} value={`project:${p.id}`}>
                        {p.title}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
              <Icon name="chevron" />
            </span>
            <span className="field__help">คู่มือจะแสดงในหน้าของเรื่องนั้นด้วย</span>
          </label>
          <label className="form__row">
            <span className="form__label">สรุปหนึ่งบรรทัด (ไม่บังคับ)</span>
            <input
              className="input"
              maxLength={L.summary}
              value={f.summary}
              placeholder="อ่านแล้วจะทำอะไรได้"
              onChange={(e) => set("summary", e.target.value)}
            />
          </label>
        </div>

        {committee ? (
          <label className="check">
            <input
              type="checkbox"
              checked={f.committeeOnly}
              onChange={(e) => set("committeeOnly", e.target.checked)}
            />
            <span>เห็นเฉพาะกรรมการ (ใช้กับคู่มือส่งต่องานของกรรมการ)</span>
          </label>
        ) : null}
      </section>

      <section className="card form" aria-labelledby="guide-body">
        <CardHead title="เนื้อหา" id="guide-body">
          <div className="seg" role="radiogroup" aria-label="มุมมอง">
            {(
              [
                [false, "เขียน"],
                [true, "ดูตัวอย่าง"],
              ] as const
            ).map(([value, label]) => (
              <label key={label} className="seg__opt">
                <input
                  type="radio"
                  name="guide-view"
                  checked={preview === value}
                  onChange={() => setPreview(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </CardHead>
        {preview ? (
          f.body.trim() ? (
            <RichText text={f.body} />
          ) : (
            <p className="dash">ยังไม่มีเนื้อหา</p>
          )
        ) : (
          <>
            <textarea
              ref={area}
              className="textarea guide-area"
              rows={20}
              maxLength={L.body}
              value={f.body}
              aria-label="เนื้อหาของคู่มือ"
              onChange={(e) => set("body", e.target.value)}
            />
            <div className="guide-tools">
              <label
                className="btn"
                data-state={uploading ? "loading" : undefined}
              >
                <Icon name="image" />
                {uploading ? "กำลังอัปโหลด" : "แทรกรูป"}
                <input
                  className="visually-hidden"
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    void addImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <span className="field__help">
                ## หัวข้อ, ### หัวข้อย่อย, ขึ้นต้นบรรทัดด้วย - หรือ 1. เป็นรายการ,
                **ตัวหนา**, `โค้ด`, ลิงก์วางได้ทั้งลิงก์
              </span>
            </div>
            <p className="field__help">
              ห้ามใส่รหัสผ่านหรือกุญแจของบัญชีใด ๆ ในคู่มือ ให้บอกเพียงว่าใครเป็นผู้ถือและขอได้ที่ไหน
            </p>
          </>
        )}
        {guide ? (
          <div className="danger">
            {asking ? (
              <>
                <p>
                  <strong>ลบคู่มือ &quot;{guide.title}&quot;?</strong>{" "}
                  ห้องคุยของคู่มือนี้จะถูกลบด้วย และกู้คืนไม่ได้
                </p>
                <div className="danger__act">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setAsking(false)}
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    disabled={pending}
                    onClick={remove}
                  >
                    ยืนยันลบ
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="btn btn--danger-quiet"
                onClick={() => setAsking(true)}
              >
                ลบคู่มือนี้
              </button>
            )}
          </div>
        ) : null}
      </section>
    </form>
  );
}
