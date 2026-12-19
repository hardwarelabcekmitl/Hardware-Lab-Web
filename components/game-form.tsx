"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { deleteGame, saveGame } from "@/app/(app)/manage/games/actions";
import {
  GAME_LEVEL,
  GAME_LIMIT,
  tagsFromText,
  type Game,
  type GameLevel,
} from "@/lib/game-format";
import { uploadImage } from "@/lib/upload";

// ฟอร์มเพิ่มและแก้บอร์ดเกมหนึ่งเกม ใช้ที่ /manage/games/new และ /manage/games/<id>
// knownTags = แนวเกมที่เกมอื่นใช้อยู่ กดเลือกได้ เพื่อให้สะกดตรงกันและตัวกรองของหน้าสาธารณะรวมกลุ่มถูก
const LANGUAGES = ["ไทย", "อังกฤษ", "ไม่ต้องอ่าน"];

export function GameForm({
  game,
  knownTags,
}: {
  game: Game | null;
  knownTags: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState(game?.name ?? "");
  const [photo, setPhoto] = useState(game?.photo ?? "");
  const [playersMin, setPlayersMin] = useState(String(game?.playersMin ?? 2));
  const [playersMax, setPlayersMax] = useState(String(game?.playersMax ?? 4));
  const [minutes, setMinutes] = useState(String(game?.minutes ?? 30));
  const [copies, setCopies] = useState(String(game?.copies ?? 1));
  const [level, setLevel] = useState<GameLevel>(game?.level ?? "easy");
  const [tagText, setTagText] = useState((game?.tags ?? []).join(", "));
  const [language, setLanguage] = useState(game?.language ?? "");
  const [summary, setSummary] = useState(game?.summary ?? "");
  const [rulesUrl, setRulesUrl] = useState(game?.rulesUrl ?? "");
  const [isPublic, setIsPublic] = useState(game?.isPublic ?? true);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const tags = tagsFromText(tagText);
  const toggleTag = (t: string) =>
    setTagText(
      (tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]).join(
        ", ",
      ),
    );

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      // กล่องเกมแสดงเป็นรูปสี่เหลี่ยมจัตุรัส ด้านยาว 1200 px พอสำหรับการ์ดและหน้าของเกม
      setPhoto(await uploadImage(file, "games", 1200));
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError("");
      const res = await saveGame(game?.id ?? null, {
        name,
        photo: photo || undefined,
        playersMin: Number(playersMin),
        playersMax: Number(playersMax),
        minutes: Number(minutes),
        copies: Number(copies),
        level,
        tags,
        language,
        summary,
        rulesUrl: rulesUrl || undefined,
        isPublic,
      }).catch(() => ({ error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" }));
      if (res.error) return setError(res.error);
      router.push("/manage/games?saved=1");
      router.refresh();
    });
  };
  const remove = () =>
    start(async () => {
      if (!game) return;
      setError("");
      const res = await deleteGame(game.id).catch(() => ({
        error: "ลบไม่สำเร็จ ลองใหม่อีกครั้ง",
      }));
      if (res.error) return setError(res.error);
      router.push("/manage/games?deleted=1");
      router.refresh();
    });

  const num = (
    label: string,
    value: string,
    set: (v: string) => void,
    min: number,
    max: number,
  ) => (
    <label className="form__row">
      <span className="form__label">{label}</span>
      <input
        className="input"
        type="number"
        inputMode="numeric"
        required
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );

  return (
    <form className="form" onSubmit={save}>
      <label className="form__row">
        <span className="form__label">ชื่อเกม</span>
        <input
          className="input"
          required
          maxLength={GAME_LIMIT.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <div className="form__row">
        <span className="form__label">รูปกล่องเกม (ไม่บังคับ)</span>
        <div className="gf__photo">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : null}
          <label className="btn" data-state={uploading ? "loading" : undefined}>
            <Icon name="image" />
            {uploading ? "กำลังอัปโหลด" : photo ? "เปลี่ยนรูป" : "เลือกรูป"}
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                void pickPhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {photo ? (
            <button className="btn" type="button" onClick={() => setPhoto("")}>
              นำรูปออก
            </button>
          ) : null}
        </div>
        <span className="field__help">
          ถ่ายกล่องเกมของแล็บเอง ให้กล่องอยู่กลางรูป การ์ดจะตัดรูปเป็นสี่เหลี่ยมจัตุรัส
          หน้านี้เปิดสาธารณะ ไม่ควรใช้รูปจากเว็บของผู้ผลิต
        </span>
      </div>

      <div className="form__two gf__nums">
        {num("ผู้เล่นน้อยสุด", playersMin, setPlayersMin, 1, 99)}
        {num("ผู้เล่นมากสุด", playersMax, setPlayersMax, 1, 99)}
        {num("เวลาเล่น (นาที)", minutes, setMinutes, 5, 600)}
        {num("จำนวนชุดที่มี", copies, setCopies, 1, 99)}
      </div>

      <fieldset className="form__row mf__set">
        <legend className="form__label">ระดับ</legend>
        <div className="seg" role="radiogroup">
          {(Object.keys(GAME_LEVEL) as GameLevel[]).map((k) => (
            <label key={k} className="seg__opt">
              <input
                type="radio"
                name="gf-level"
                checked={level === k}
                onChange={() => setLevel(k)}
              />
              <span>{GAME_LEVEL[k]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="form__row">
        <span className="form__label">แนวเกม (ไม่บังคับ)</span>
        <input
          className="input"
          value={tagText}
          placeholder="เช่น ปาร์ตี้, วางแผน"
          onChange={(e) => setTagText(e.target.value)}
        />
        <span className="field__help">
          คั่นด้วยจุลภาค ไม่เกิน {GAME_LIMIT.tags} แนว หน้าสาธารณะใช้แนวเกมเป็นตัวกรอง
          จึงควรสะกดให้ตรงกับเกมอื่น
        </span>
      </label>
      {knownTags.length ? (
        <div className="chips gf__tags" role="group" aria-label="แนวเกมที่ใช้อยู่">
          {knownTags.map((t) => (
            <button
              key={t}
              type="button"
              className={tags.includes(t) ? "chip chip--teach" : "chip"}
              aria-pressed={tags.includes(t)}
              onClick={() => toggleTag(t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : null}

      <div className="form__two gf__pair">
        <label className="form__row">
          <span className="form__label">ภาษาของเกม (ไม่บังคับ)</span>
          <input
            className="input"
            maxLength={GAME_LIMIT.language}
            list="gf-languages"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          />
          <datalist id="gf-languages">
            {LANGUAGES.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </label>
        <label className="form__row">
          <span className="form__label">ลิงก์วิธีเล่น (ไม่บังคับ)</span>
          <input
            className="input"
            type="url"
            inputMode="url"
            maxLength={GAME_LIMIT.url}
            placeholder="https://"
            value={rulesUrl}
            onChange={(e) => setRulesUrl(e.target.value)}
          />
        </label>
      </div>

      <label className="form__row">
        <span className="form__label">สรุปสั้น ๆ ว่าเล่นอย่างไร (ไม่บังคับ)</span>
        <textarea
          className="textarea"
          rows={3}
          maxLength={GAME_LIMIT.summary}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
        />
        แสดงในหน้าบอร์ดเกม
      </label>

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="gf__acts">
        <button
          className="btn btn--primary"
          type="submit"
          disabled={pending || uploading}
          data-state={pending ? "loading" : undefined}
        >
          บันทึก
        </button>
        <Link className="btn" href="/manage/games">
          ยกเลิก
        </Link>
      </div>

      {game ? (
        <div className="danger">
          {asking ? (
            <>
              <p>
                <strong>ลบ {game.name} ออกจากคลัง?</strong>{" "}
                เกมนี้จะหายจากหน้าบอร์ดเกม ถ้าแค่ไม่อยากให้แสดง
                ให้นำเครื่องหมายแสดงในหน้าบอร์ดเกมออกแทน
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
                  onClick={remove}
                >
                  ลบเกมนี้
                </button>
              </div>
            </>
          ) : (
            <button
              className="btn btn--danger-quiet"
              type="button"
              onClick={() => setAsking(true)}
            >
              ลบเกมนี้
            </button>
          )}
        </div>
      ) : null}
    </form>
  );
}
