"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Icon } from "@/components/icons";
import { Thai } from "@/components/thai";
import { CardHead } from "@/components/ui";
import {
  FEATURE_HELP,
  FEATURE_LIMIT,
  FEATURE_ORDER,
  FEATURE_STATUS,
  type FeatureStatus,
  type WebFeature,
} from "@/lib/feature-format";
import { deleteFeature, saveFeature } from "./actions";

export function FeaturesClient({
  items,
  committee,
  dbError,
}: {
  items: WebFeature[];
  committee: boolean;
  dbError?: string;
}) {
  const [editing, setEditing] = useState<WebFeature | "new" | null>(null);
  const [done, setDone] = useState("");

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ฟีเจอร์ของเว็บแล็บ</h1>
            <p className="lede">
              <Thai>
                สิ่งที่เว็บนี้ทำได้แล้ว และสิ่งที่กำลังจะทำ ถ้างานของคุณ เกี่ยวกับเรื่องในรายการนี้
                คุยกับกรรมการแล็บก่อนเริ่ม จะได้ไม่ทำซ้ำกัน
              </Thai>
            </p>
          </div>
        </div>
        {committee ? (
          <button
            className="btn btn--primary"
            type="button"
            disabled={Boolean(dbError)}
            onClick={() => setEditing("new")}
          >
            <Icon name="plus" />
            เพิ่มรายการ
          </button>
        ) : null}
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

      {items.length === 0 && !dbError ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีรายการ</h3>
            <p>
              {committee
                ? "เพิ่มได้ที่ปุ่มเพิ่มรายการ ใส่ชื่อฟีเจอร์ สถานะ และคำอธิบายสั้น ๆ"
                : "กรรมการแล็บจะเพิ่มรายการฟีเจอร์ของเว็บที่นี่"}
            </p>
          </div>
        </section>
      ) : null}

      {FEATURE_ORDER.map((status) => {
        const list = items.filter((f) => f.status === status);
        if (!list.length) return null;
        return (
          <section
            key={status}
            className="card"
            aria-labelledby={`feat-${status}`}
          >
            <CardHead title={FEATURE_STATUS[status]} id={`feat-${status}`}>
              <span className="count">{list.length}</span>
            </CardHead>
            <p className="feat__help">{FEATURE_HELP[status]}</p>
            <ul className="feats">
              {list.map((f) => (
                <li key={f.id} className="feat">
                  <span className="feat__main">
                    <span className="feat__title">{f.title}</span>
                    {f.detail ? (
                      <span className="feat__detail">{f.detail}</span>
                    ) : null}
                    {f.owner ? (
                      <span className="feat__detail">ติดต่อ {f.owner}</span>
                    ) : null}
                  </span>
                  <span className="feat__end">
                    {f.href ? (
                      <Link className="btn" href={f.href}>
                        เปิดหน้า
                      </Link>
                    ) : null}
                    {committee ? (
                      <button
                        type="button"
                        className="ibtn ibtn--plain"
                        aria-label={`แก้ ${f.title}`}
                        onClick={() => setEditing(f)}
                      >
                        <Icon name="pencil" />
                      </button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {editing ? (
        <FeatureForm
          key={editing === "new" ? "new" : editing.id}
          feature={editing === "new" ? null : editing}
          onClose={(message) => {
            setEditing(null);
            if (message) setDone(message);
          }}
        />
      ) : null}
    </div>
  );
}

// หน้าต่างเพิ่มและแก้รายการ แบบเดียวกับหน้าต่างฟอร์มอื่นของเว็บ (.dialog ใน app.css)
function FeatureForm({
  feature,
  onClose,
}: {
  feature: WebFeature | null;
  onClose: (done?: string) => void;
}) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(feature?.title ?? "");
  const [status, setStatus] = useState<FeatureStatus>(
    feature?.status ?? "planned",
  );
  const [detail, setDetail] = useState(feature?.detail ?? "");
  const [href, setHref] = useState(feature?.href ?? "");
  const [owner, setOwner] = useState(feature?.owner ?? "");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // ไม่สั่ง close ตอนถอดออก: โหมดพัฒนาของ React ติดตั้งสองรอบ
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);

  const run = (what: string, fn: () => Promise<{ error?: string }>, ok: string) =>
    start(async () => {
      setError("");
      const res = await fn().catch(() => ({
        error: `${what}ไม่สำเร็จ ลองใหม่อีกครั้ง`,
      }));
      if (res.error) return setError(res.error);
      router.refresh();
      onClose(ok);
    });
  const save = (e: FormEvent) => {
    e.preventDefault();
    run(
      "บันทึก",
      () =>
        saveFeature(feature?.id ?? null, {
          title,
          status,
          detail,
          href: href || undefined,
          owner,
        }),
      feature ? `บันทึก ${title} แล้ว` : `เพิ่ม ${title} แล้ว`,
    );
  };

  return (
    <dialog
      className="dialog"
      ref={dlg}
      aria-labelledby="ff-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={save}>
        <div className="dialog__head">
          <h2 id="ff-title">{feature ? "แก้รายการ" : "เพิ่มรายการ"}</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={() => onClose()}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body form">
          <label className="form__row">
            <span className="form__label">ชื่อฟีเจอร์</span>
            <input
              className="input"
              required
              minLength={2}
              maxLength={FEATURE_LIMIT.title}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="form__row">
            <span className="form__label">สถานะ</span>
            <span className="pick">
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as FeatureStatus)}
              >
                {FEATURE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {FEATURE_STATUS[s]}: {FEATURE_HELP[s]}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </span>
          </label>
          <label className="form__row">
            <span className="form__label">ทำอะไรได้ (ไม่บังคับ)</span>
            <textarea
              className="textarea"
              rows={3}
              maxLength={FEATURE_LIMIT.detail}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
            />
          </label>
          <label className="form__row">
            <span className="form__label">หน้าในเว็บ (ไม่บังคับ)</span>
            <input
              className="input"
              maxLength={81}
              placeholder="/sessions"
              value={href}
              onChange={(e) => setHref(e.target.value.trim())}
            />
            <span className="field__help">ใส่เมื่อเปิดใช้ได้แล้ว ขึ้นต้นด้วย /</span>
          </label>
          <label className="form__row">
            <span className="form__label">ผู้ที่ควรคุยด้วย (ไม่บังคับ)</span>
            <input
              className="input"
              maxLength={FEATURE_LIMIT.owner}
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            />
            <span className="field__help">
              ชื่อเล่นของคนที่ดูแลเรื่องนี้ สมาชิกทุกคนเห็น
            </span>
          </label>
          {feature ? (
            <div className="danger">
              {asking ? (
                <>
                  <p>
                    <strong>ลบ {feature.title} ออกจากรายการ?</strong>
                  </p>
                  <div className="danger__act">
                    <button
                      className="btn"
                      type="button"
                      disabled={pending}
                      onClick={() => setAsking(false)}
                    >
                      ไม่ลบ
                    </button>
                    <button
                      className="btn btn--danger"
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        run(
                          "ลบ",
                          () => deleteFeature(feature.id),
                          `ลบ ${feature.title} แล้ว`,
                        )
                      }
                    >
                      ลบรายการนี้
                    </button>
                  </div>
                </>
              ) : (
                <button
                  className="btn btn--danger-quiet"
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
        <div className="dialog__foot">
          <button className="btn" type="button" onClick={() => onClose()}>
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
        </div>
      </form>
    </dialog>
  );
}
