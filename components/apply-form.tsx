"use client";

import { useEffect, useState } from "react";
import { submitApplication } from "@/app/events/actions";
import { Icon } from "@/components/icons";
import { RichText } from "@/components/rich-text";
import { Thai } from "@/components/thai";
import {
  APPLY_COOKIE,
  FILE_ACCEPT,
  KMITL_DOMAIN,
  LIMIT,
  type Answer,
  type FileAnswer,
  type FormField,
} from "@/lib/open-event-format";
import { dateParts, hhmm } from "@/lib/thai-date";
import { createSupabaseBrowser } from "@/lib/supabase/browser";
import { uploadApplicationFile } from "@/lib/upload";

// ฟอร์มสมัครในหน้าอีเวนต์ (/events/<slug>) ผู้สมัครไม่ต้องเข้าสู่ระบบ
// ส่งสองขั้น: อัปโหลดรูปและไฟล์เข้า bucket applications ก่อน แล้วส่งคำตอบพร้อม path ไปที่ submitApplication
// ช่องที่จำเป็นตรวจที่นี่เพื่อบอกผู้สมัครทันที และฐานข้อมูลตรวจซ้ำอีกชั้น
//
// kmitlOnly: ต้องเข้าสู่ระบบด้วย Google บัญชี @kmitl.ac.th ก่อน ฟอร์มจึงแสดง (กรอกก่อนแล้วไปเข้าสู่ระบบ คำตอบจะหาย)
// เข้าสู่ระบบผ่าน /auth/callback เดียวกับสมาชิก คุกกี้ APPLY_COOKIE บอกให้กลับมาหน้านี้ และไม่ต้องเป็นสมาชิกแล็บ
// onePerAccount: ถ้าบัญชีนี้ส่งแล้ว ไม่แสดงฟอร์ม allowEdit: แสดงฟอร์มพร้อมคำตอบเดิมให้แก้ (my_event_response ใน 0019)

// ใบสมัครเดิมของบัญชีที่เข้าสู่ระบบ answers มีเฉพาะอีเวนต์ที่แก้ไขได้
type Mine = { answers?: Record<string, unknown>; sentAt: string; editedAt?: string };

const isFileAnswer = (v: unknown): v is FileAnswer =>
  !!v &&
  typeof v === "object" &&
  typeof (v as FileAnswer).path === "string" &&
  typeof (v as FileAnswer).name === "string";

const SIGNIN_ERROR: Record<string, string> = {
  domain: "เข้าสู่ระบบได้เฉพาะบัญชี @kmitl.ac.th เลือกบัญชีใหม่อีกครั้ง",
  failed: "เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง",
};

async function signInKmitl(switchAccount = false) {
  const supabase = createSupabaseBrowser();
  if (switchAccount) await supabase.auth.signOut();
  document.cookie = `${APPLY_COOKIE}=${location.pathname}; path=/; max-age=900; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${location.origin}/auth/callback`,
      queryParams: { hd: "kmitl.ac.th", prompt: "select_account" },
    },
  });
}

export function ApplyForm({
  eventId,
  fields,
  kmitlOnly,
  onePerAccount,
  allowEdit,
  doneMessage,
}: {
  eventId: string;
  fields: FormField[];
  kmitlOnly: boolean;
  onePerAccount: boolean;
  allowEdit: boolean;
  doneMessage: string; // เขียนโดยกรรมการ ว่าง = ข้อความตั้งต้น
}) {
  // undefined = กำลังตรวจ, null = ยังไม่ได้เข้าสู่ระบบด้วยบัญชี KMITL
  const [account, setAccount] = useState<string | null | undefined>(
    kmitlOnly ? undefined : null,
  );
  const [signinError, setSigninError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  useEffect(() => {
    if (!kmitlOnly) return;
    createSupabaseBrowser()
      .auth.getSession()
      .then(({ data }) => {
        // เหตุผลที่เข้าสู่ระบบไม่สำเร็จ จาก /auth/callback
        const reason = new URLSearchParams(location.search).get("signin") ?? "";
        if (SIGNIN_ERROR[reason]) setSigninError(SIGNIN_ERROR[reason]);
        const email = data.session?.user.email?.toLowerCase() ?? "";
        setAccount(email.endsWith(KMITL_DOMAIN) ? email : null);
      });
  }, [kmitlOnly]);

  // undefined = กำลังตรวจ, null = ยังไม่เคยส่ง
  const [mine, setMine] = useState<Mine | null | undefined>(
    onePerAccount ? undefined : null,
  );
  const [text, setText] = useState<Record<string, string>>({});
  const [kept, setKept] = useState<Record<string, FileAnswer | undefined>>({});
  useEffect(() => {
    if (!onePerAccount || !account) return;
    createSupabaseBrowser()
      .rpc("my_event_response", { p_event: eventId })
      .then(({ data, error }) => {
        const r = (error ? null : data) as {
          answers?: Record<string, unknown> | null;
          created_at?: string;
          updated_at?: string | null;
        } | null;
        if (!r?.created_at) return setMine(null);
        const answers = r.answers ?? undefined;
        setMine({ answers, sentAt: r.created_at, editedAt: r.updated_at ?? undefined });
        if (!answers) return;
        // ใส่คำตอบเดิมลงฟอร์ม ค่าจากฐานข้อมูลตรวจชนิดอีกครั้ง
        const t: Record<string, string> = {};
        const k: Record<string, FileAnswer> = {};
        for (const f of fields) {
          const v = answers[f.id];
          if (typeof v === "string") t[f.id] = v;
          else if (isFileAnswer(v)) k[f.id] = { path: v.path, name: v.name };
        }
        setText(t);
        setKept(k);
      });
  }, [onePerAccount, account, eventId, fields]);
  const editing = allowEdit && !!mine?.answers;
  // ใบที่ส่งแล้วแสดงเป็นสรุปก่อน กด แก้ไขคำตอบ จึงเปิดฟอร์มพร้อมคำตอบเดิม
  const [reopen, setReopen] = useState(false);
  const startSignIn = async (switchAccount = false) => {
    setSigningIn(true);
    setSigninError("");
    const { error } = await signInKmitl(switchAccount);
    if (error) {
      setSigningIn(false);
      setSigninError(SIGNIN_ERROR.failed);
    }
  };

  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [step, setStep] = useState<"idle" | "upload" | "send" | "done">("idle");
  const busy = step === "upload" || step === "send";

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const trap = String(new FormData(e.currentTarget).get("website") ?? "");
    const missing: Record<string, string> = {};
    for (const f of fields) {
      const empty =
        f.type === "image" || f.type === "file"
          ? !files[f.id] && !kept[f.id]
          : !(text[f.id] ?? "").trim();
      if (f.required && empty) missing[f.id] = "ช่องนี้จำเป็นต้องกรอก";
    }
    setErrors(missing);
    const first = Object.keys(missing)[0];
    if (first) {
      document.getElementById(`q-${first}`)?.focus();
      setError("ยังกรอกไม่ครบ ตรวจช่องที่มีข้อความสีแดง");
      return;
    }

    const answers: Record<string, Answer> = {};
    for (const f of fields) {
      const v = (text[f.id] ?? "").trim();
      if (v) answers[f.id] = v;
      // ไฟล์เดิมที่ไม่ได้เปลี่ยน
      const old = kept[f.id];
      if (old) answers[f.id] = old;
    }
    try {
      setStep("upload");
      for (const f of fields) {
        const file = files[f.id];
        if (file) answers[f.id] = await uploadApplicationFile(file, eventId, f.type === "image");
      }
    } catch (err) {
      setStep("idle");
      setError(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
      return;
    }
    setStep("send");
    const res = await submitApplication(eventId, answers, trap);
    if (res.ok) {
      setStep("done");
      return;
    }
    setStep("idle");
    if (res.signin) setAccount(null);
    setError(res.error ?? "ส่งใบสมัครไม่สำเร็จ ลองใหม่อีกครั้ง");
    if (res.field) {
      setErrors({ [res.field]: res.error ?? "" });
      document.getElementById(`q-${res.field}`)?.focus();
    }
  };

  if (step === "done")
    return (
      <div className="pub-done" role="status">
        <Icon name="check" />
        <div>
          <p className="pub-done__title">{editing ? "บันทึกการแก้ไขแล้ว" : "ส่งใบสมัครแล้ว"}</p>
          {doneMessage.trim() ? (
            <RichText text={doneMessage} thai />
          ) : (
            <p className="pub-note">
              <Thai>กรรมการแล็บ จะติดต่อกลับ ตามช่องทาง ที่ระบุไว้</Thai>
            </p>
          )}
        </div>
      </div>
    );

  if (kmitlOnly && account === undefined)
    return (
      <p className="pub-note" role="status">
        กำลังตรวจการเข้าสู่ระบบ
      </p>
    );

  if (kmitlOnly && !account)
    return (
      <div className="pub-gate">
        <p className="pub-note">
          <Thai>อีเวนต์นี้ รับเฉพาะ นักศึกษา KMITL เข้าสู่ระบบด้วยบัญชี @kmitl.ac.th ก่อนกรอกใบสมัคร</Thai>
        </p>
        {signinError || error ? (
          <p className="pub-form__error" role="alert">
            {signinError || error}
          </p>
        ) : null}
        <div className="pub-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => startSignIn()}
            disabled={signingIn}
            data-state={signingIn ? "loading" : undefined}
          >
            <Icon name="user" />
            เข้าสู่ระบบด้วยบัญชี KMITL
          </button>
        </div>
      </div>
    );

  if (onePerAccount && mine === undefined)
    return (
      <p className="pub-note" role="status">
        กำลังตรวจใบสมัครของบัญชีนี้
      </p>
    );

  const accountRow = account ? (
    <div className="pub-account">
      <p>
        สมัครด้วยบัญชี <strong>{account}</strong>
      </p>
      <button
        type="button"
        className="pub-account__switch"
        onClick={() => startSignIn(true)}
        disabled={signingIn || busy}
      >
        ใช้บัญชีอื่น
      </button>
    </div>
  ) : null;

  const when = (iso: string) => {
    const d = dateParts(iso);
    return `${d.short} ${d.year} ${hhmm(iso)}`;
  };
  const sentLine = mine ? (
    <Thai>
      {`ส่งเมื่อ ${when(mine.sentAt)}${mine.editedAt ? ` แก้ไขล่าสุด ${when(mine.editedAt)}` : ""}`}
    </Thai>
  ) : null;

  // ส่งแล้ว: สรุปว่าส่งเมื่อไร ถ้าอีเวนต์นี้แก้คำตอบได้ มีปุ่มเปิดฟอร์มพร้อมคำตอบเดิม
  if (mine && !(editing && reopen))
    return (
      <div className="pub-form">
        {accountRow}
        <div className="pub-done" role="status">
          <Icon name="check" />
          <div>
            <p className="pub-done__title">บัญชีนี้ส่งใบสมัครแล้ว</p>
            <p className="pub-note">{sentLine}</p>
            <p className="pub-note">
              {editing ? (
                <Thai>อีเวนต์นี้ ส่งได้บัญชีละ หนึ่งครั้ง และแก้คำตอบได้ จนกว่าการรับสมัคร จะปิด</Thai>
              ) : (
                <Thai>อีเวนต์นี้ ส่งได้บัญชีละ หนึ่งครั้ง และแก้คำตอบไม่ได้</Thai>
              )}
            </p>
          </div>
        </div>
        {editing ? (
          <div className="pub-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setReopen(true);
                // เลื่อนไปช่องแรกของฟอร์มหลังแสดง
                requestAnimationFrame(() =>
                  document.getElementById(`q-${fields[0]?.id}`)?.focus(),
                );
              }}
            >
              <Icon name="pencil" />
              แก้ไขคำตอบ
            </button>
          </div>
        ) : null}
      </div>
    );

  return (
    <form className="pub-form" onSubmit={submit} noValidate>
      {accountRow}
      {editing ? (
        <p className="pub-note">
          {sentLine} <Thai>แก้คำตอบได้ จนกว่าจะปิดรับสมัคร</Thai>
        </p>
      ) : null}
      {/* ช่องดักบอท คนมองไม่เห็นและไม่ได้กรอก */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          เว็บไซต์
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {fields.map((f) => {
        const err = errors[f.id];
        const errId = err ? `q-${f.id}-err` : undefined;
        const mark = f.required ? (
          <span className="pub-field__req"> (จำเป็น)</span>
        ) : null;
        const set = (v: string) => setText((t) => ({ ...t, [f.id]: v }));

        if (f.type === "choice")
          return (
            <fieldset key={f.id} className="pub-field" aria-describedby={errId}>
              <legend className="pub-field__label">
                {f.label}
                {mark}
              </legend>
              <div className="pub-choices">
                {(f.options ?? []).map((o, i) => (
                  <label key={o} className="pub-choice">
                    <input
                      type="radio"
                      id={i === 0 ? `q-${f.id}` : undefined}
                      name={f.id}
                      value={o}
                      checked={text[f.id] === o}
                      onChange={() => set(o)}
                    />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
              {err ? <FieldError id={errId!} text={err} /> : null}
            </fieldset>
          );

        if (f.type === "image" || f.type === "file") {
          const file = files[f.id];
          // ไฟล์ที่เลือกใหม่แทนไฟล์เดิม
          const shown = file?.name ?? kept[f.id]?.name;
          const drop = () => {
            setFiles((x) => ({ ...x, [f.id]: undefined }));
            if (!file) setKept((x) => ({ ...x, [f.id]: undefined }));
          };
          return (
            <div key={f.id} className="pub-field">
              <span className="pub-field__label" id={`q-${f.id}-l`}>
                {f.label}
                {mark}
              </span>
              <div className="pub-file">
                <label className="btn pub-file__pick">
                  <input
                    id={`q-${f.id}`}
                    className="visually-hidden"
                    type="file"
                    accept={f.type === "image" ? "image/*" : FILE_ACCEPT}
                    aria-labelledby={`q-${f.id}-l`}
                    aria-describedby={errId}
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = "";
                      if (!picked) return;
                      if (f.type === "file" && picked.size > LIMIT.fileMb * 1024 * 1024) {
                        setErrors((x) => ({ ...x, [f.id]: `ไฟล์ใหญ่เกิน ${LIMIT.fileMb} MB` }));
                        return;
                      }
                      setErrors((x) => ({ ...x, [f.id]: "" }));
                      setFiles((x) => ({ ...x, [f.id]: picked }));
                    }}
                  />
                  <Icon name={f.type === "image" ? "image" : "upload"} />
                  {shown ? "เปลี่ยนไฟล์" : f.type === "image" ? "เลือกรูป" : "เลือกไฟล์"}
                </label>
                {shown ? (
                  <span className="pub-file__name">
                    <span>{shown}</span>
                    <button
                      type="button"
                      className="pub-file__x"
                      aria-label={`นำ ${shown} ออก`}
                      onClick={drop}
                    >
                      <Icon name="x" />
                    </button>
                  </span>
                ) : null}
              </div>
              {f.type === "file" ? (
                <p className="pub-field__help">
                  PDF รูป หรือเอกสาร Office ไม่เกิน {LIMIT.fileMb} MB
                </p>
              ) : null}
              {err ? <FieldError id={errId!} text={err} /> : null}
            </div>
          );
        }

        const common = {
          id: `q-${f.id}`,
          className: f.type === "long" ? "pub-input pub-input--long" : "pub-input",
          value: text[f.id] ?? "",
          maxLength: f.type === "long" ? LIMIT.long : LIMIT.short,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": errId,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            set(e.target.value),
        };
        return (
          <div key={f.id} className="pub-field">
            <label className="pub-field__label" htmlFor={`q-${f.id}`}>
              {f.label}
              {mark}
            </label>
            {f.type === "long" ? <textarea rows={5} {...common} /> : <input {...common} />}
            {err ? <FieldError id={errId!} text={err} /> : null}
          </div>
        );
      })}

      <p className="pub-field__help">
        <Thai>ข้อมูลที่ส่ง เห็นได้เฉพาะ กรรมการแล็บ และใช้เพื่อ พิจารณาการสมัคร อีเวนต์นี้เท่านั้น</Thai>
      </p>
      {error ? (
        <p className="pub-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pub-actions">
        <button
          type="submit"
          className="btn btn--primary"
          disabled={busy}
          data-state={busy ? "loading" : undefined}
        >
          {step === "upload"
            ? "กำลังอัปโหลดไฟล์"
            : step === "send"
              ? "กำลังส่ง"
              : editing
                ? "บันทึกการแก้ไข"
                : "ส่งใบสมัคร"}
        </button>
      </div>
    </form>
  );
}

function FieldError({ id, text }: { id: string; text: string }) {
  return text ? (
    <p className="pub-form__error" id={id}>
      {text}
    </p>
  ) : null;
}
