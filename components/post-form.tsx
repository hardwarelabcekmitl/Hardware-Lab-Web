"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
import {
  deletePost,
  savePost,
  type SaveState,
} from "@/app/(app)/admin/posts/actions";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { KIND_LABEL, type PostKind } from "@/lib/landing";
import { MEDIA_BUCKET } from "@/lib/media";
import { createSupabaseBrowser } from "@/lib/supabase/browser";

// ฟอร์มสร้างและแก้โพสต์ของกรรมการ
//
// รูป: ย่อในเครื่องคนอัปโหลดก่อน (ด้านยาวไม่เกิน 1920 px, WebP หรือ JPEG) แล้วส่งเข้า Supabase Storage
// ด้วยบัญชีที่ล็อกอินอยู่ กฎของ storage ยอมเฉพาะกรรมการ ฟอร์มเก็บเฉพาะที่อยู่ของรูป
export type PostInitial = {
  slug: string;
  kind: PostKind;
  title: string;
  tag: string;
  event: string;
  client: string;
  date: string;
  detail: string;
  cover: string;
  gallery: string[];
  isPublic: boolean;
};

// 1920 px ยังคมบนจอคอมและมือถือ รูปละราว 200 ถึง 300 KB ทำให้ 1 GB ของแผนฟรีเก็บได้หลายพันรูป
const MAX_SIDE = 1920;

// ย่อรูปให้ด้านยาวไม่เกิน MAX_SIDE ใช้ WebP ถ้าเบราว์เซอร์ทำได้ ไม่งั้นใช้ JPEG (Safari)
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const encode = (type: string, q: number) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
  const webp = await encode("image/webp", 0.82);
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg", 0.85);
  if (!jpeg) throw new Error("แปลงรูปไม่สำเร็จ");
  return jpeg;
}

async function upload(file: File): Promise<string> {
  const blob = await shrink(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `posts/${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const storage = createSupabaseBrowser().storage.from(MEDIA_BUCKET);
  const { error } = await storage.upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error)
    throw new Error(
      error.message.includes("row-level security")
        ? "บัญชีนี้ไม่มีสิทธิ์อัปโหลด"
        : "อัปโหลดไม่สำเร็จ",
    );
  return storage.getPublicUrl(path).data.publicUrl;
}

const KINDS: PostKind[] = ["activity", "work", "award"];
const thisYear = new Date().getFullYear();

export function PostForm({
  initial,
  canUpload,
}: {
  initial?: PostInitial;
  canUpload: boolean;
}) {
  const [state, action, saving] = useActionState<SaveState, FormData>(
    savePost,
    {},
  );
  const [kind, setKind] = useState<PostKind>(initial?.kind ?? "activity");
  // ป้ายตามชนิดและปี จนกว่าจะมีคนพิมพ์แก้เอง
  const [tag, setTag] = useState(
    initial?.tag ?? `${KIND_LABEL[initial?.kind ?? "activity"]} ${thisYear}`,
  );
  const [tagEdited, setTagEdited] = useState(Boolean(initial));
  const [cover, setCover] = useState(initial?.cover ?? "");
  const [gallery, setGallery] = useState<string[]>(initial?.gallery ?? []);
  const [busy, setBusy] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const run = async (files: FileList | null, into: "cover" | "gallery") => {
    if (!files?.length) return;
    setUploadError("");
    const list = into === "cover" ? [files[0]] : Array.from(files);
    setBusy((n) => n + list.length);
    for (const f of list) {
      try {
        const url = await upload(f);
        if (into === "cover") setCover(url);
        else setGallery((g) => [...g, url]);
      } catch (e) {
        setUploadError(
          `${f.name}: ${e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ"}`,
        );
      } finally {
        setBusy((n) => n - 1);
      }
    }
  };

  const award = kind === "award";

  return (
    <form className="stack stack--full" action={action}>
      <section className="card">
        <CardHead title={initial ? "แก้โพสต์" : "สร้างโพสต์"}>
          <Link className="btn" href="/admin/posts">
            กลับไปรายการ
          </Link>
        </CardHead>

        <input type="hidden" name="slug" value={initial?.slug ?? ""} />
        <input type="hidden" name="cover" value={cover} />
        <input type="hidden" name="gallery" value={JSON.stringify(gallery)} />

        <div className="form">
          <div className="form__row">
            <span className="form__label" id="kind-l">
              ชนิด
            </span>
            <div className="seg" role="radiogroup" aria-labelledby="kind-l">
              {KINDS.map((k) => (
                <label key={k} className="seg__opt">
                  <input
                    type="radio"
                    name="kind"
                    value={k}
                    checked={kind === k}
                    onChange={() => {
                      setKind(k);
                      if (!tagEdited) setTag(`${KIND_LABEL[k]} ${thisYear}`);
                    }}
                  />
                  <span>{KIND_LABEL[k]}</span>
                </label>
              ))}
            </div>
            <p className="field__help">
              {award
                ? "รางวัลจะขึ้นใน Hall of Fame"
                : "กิจกรรมและผลงานจะขึ้นในแถวผลงานของหน้าแรก"}
            </p>
          </div>

          <div className="form__row">
            <label className="form__label" htmlFor="f-title">
              {award ? "ชื่อรางวัล" : "ชื่อโพสต์"}
            </label>
            <input
              className="input"
              id="f-title"
              name="title"
              required
              maxLength={120}
              defaultValue={initial?.title}
              placeholder={
                award ? "เช่น รางวัลชนะเลิศ" : "เช่น Hardware Training 2026"
              }
            />
          </div>

          {award ? (
            <div className="form__row">
              <label className="form__label" htmlFor="f-event">
                รายการแข่งขัน
              </label>
              <input
                className="input"
                id="f-event"
                name="event"
                maxLength={120}
                defaultValue={initial?.event}
                placeholder={`เช่น ชื่อรายการ ${thisYear}`}
              />
            </div>
          ) : null}

          <div className="form__two">
            <div className="form__row">
              <label className="form__label" htmlFor="f-tag">
                ป้ายบนการ์ด
              </label>
              <input
                className="input"
                id="f-tag"
                name="tag"
                maxLength={40}
                value={tag}
                onChange={(e) => {
                  setTag(e.target.value);
                  setTagEdited(true);
                }}
              />
            </div>
            <div className="form__row">
              <label className="form__label" htmlFor="f-date">
                วันที่
              </label>
              <input
                className="input"
                id="f-date"
                name="date"
                maxLength={60}
                defaultValue={initial?.date}
                placeholder="เช่น 19 ถึง 21 พ.ย. 2026"
              />
            </div>
          </div>

          <div className="form__row">
            <label className="form__label" htmlFor="f-client">
              {award ? "ทีมและผลงาน" : "ทำให้ใคร หรือร่วมกับใคร"}
            </label>
            <input
              className="input"
              id="f-client"
              name="client"
              maxLength={120}
              defaultValue={initial?.client}
              placeholder={award ? "เช่น ทีม ... กับผลงาน ..." : "ไม่มีก็เว้นได้"}
            />
          </div>

          <div className="form__row">
            <label className="form__label" htmlFor="f-detail">
              รายละเอียด
            </label>
            <textarea
              className="textarea"
              id="f-detail"
              name="detail"
              maxLength={6000}
              defaultValue={initial?.detail}
            />
            <p className="field__help">
              เว้นบรรทัดว่างเพื่อขึ้นย่อหน้าใหม่ และเว้นวรรคตรงที่ยอมให้ตัดบรรทัด
            </p>
          </div>
        </div>
      </section>

      <section className="card">
        <CardHead title="รูป" />
        {!canUpload ? (
          <p className="form__error">ยังไม่ได้ตั้งค่า Supabase จึงยังใส่รูปไม่ได้</p>
        ) : null}

        <div className="form">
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
                    aria-label="เอารูปปกออก"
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
              onChange={(e) =>
                run(e.target.files, "cover").then(() => (e.target.value = ""))
              }
            />
          </div>

          <div className="form__row">
            <span className="form__label">รูปเพิ่มในหน้ารายละเอียด</span>
            <div className="uploads">
              {gallery.map((g, i) => (
                <div key={g} className="upload">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g} alt={`รูปที่ ${i + 1}`} />
                  <button
                    type="button"
                    className="ibtn"
                    aria-label={`เอารูปที่ ${i + 1} ออก`}
                    onClick={() =>
                      setGallery((list) => list.filter((x) => x !== g))
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
              ))}
              {Array.from({ length: busy }, (_, i) => (
                <div
                  key={`busy-${i}`}
                  className="upload upload--busy"
                  role="status"
                >
                  กำลังอัปโหลด
                </div>
              ))}
              <button
                type="button"
                className="upload upload--add"
                onClick={() => galleryInput.current?.click()}
                disabled={!canUpload}
              >
                <Icon name="image" />
                <span>เพิ่มรูป</span>
              </button>
            </div>
            <input
              ref={galleryInput}
              className="visually-hidden"
              type="file"
              accept="image/*"
              multiple
              tabIndex={-1}
              onChange={(e) =>
                run(e.target.files, "gallery").then(() => (e.target.value = ""))
              }
            />
            <p className="field__help">
              เลือกหลายรูปพร้อมกันได้ เว็บย่อรูปให้ด้านยาวไม่เกิน 1920 px ก่อนส่ง
            </p>
          </div>
          {uploadError ? (
            <p className="form__error" role="alert">
              {uploadError}
            </p>
          ) : null}
        </div>
      </section>

      <section className="card">
        <div className="form__end">
          <label className="check">
            <input
              type="checkbox"
              name="is_public"
              defaultChecked={initial?.isPublic ?? true}
            />
            <span>แสดงบนหน้าเว็บ</span>
          </label>
          {state.error ? (
            <p className="form__error" role="alert">
              {state.error}
            </p>
          ) : null}
          <button
            type="submit"
            className="btn btn--primary"
            disabled={saving || busy > 0}
            data-state={saving ? "loading" : undefined}
          >
            {busy > 0 ? "รอรูปอัปโหลด" : "บันทึก"}
          </button>
        </div>
        <p className="field__help">
          ไม่อยากให้โพสต์ขึ้นเว็บชั่วคราว ให้ติ๊ก แสดงบนหน้าเว็บ ออก โพสต์ยังอยู่และเปิดกลับได้
        </p>
        {initial ? <DeleteBox slug={initial.slug} /> : null}
      </section>
    </form>
  );
}

// ลบโพสต์ถาวร กดสองจังหวะ: ลบโพสต์ แล้วยืนยัน ลบโพสต์และรูปทั้งหมด
function DeleteBox({ slug }: { slug: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const confirm = () =>
    start(async () => {
      const res = await deletePost(slug);
      if (res?.error) setError(res.error);
    });
  return (
    <div className="danger">
      {asking ? (
        <>
          <p>
            <strong>ลบโพสต์นี้ถาวร?</strong> รูปทั้งหมดของโพสต์จะถูกลบด้วย กู้คืนไม่ได้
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
              ลบโพสต์และรูปทั้งหมด
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="btn btn--danger-quiet"
          onClick={() => setAsking(true)}
        >
          ลบโพสต์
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
