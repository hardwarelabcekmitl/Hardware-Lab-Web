"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { addNote, deleteNote } from "@/app/(app)/notes-actions";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { Avatar } from "@/components/ui";
import type { Note } from "@/lib/notes";

// กระทู้คุยของหนึ่งเรื่อง หน้าตาแบบห้องแชตใน Discord
// ข้อความเรียงจากเก่าไปใหม่ ช่องพิมพ์อยู่ล่างสุด Enter ส่ง Shift+Enter ขึ้นบรรทัดใหม่
// ลิงก์ที่แปะในข้อความกดได้ และแสดงเป็นการ์ดใต้ข้อความ ไม่รับไฟล์ ไฟล์ให้ฝาก Google Drive แล้วแปะลิงก์
// แต่ละโพสต์เปิดเธรดตอบกลับได้หนึ่งชั้น ข้อความติดกันของคนเดิมภายใน 7 นาทีรวมเป็นก้อนเดียวเหมือน Discord
export type Viewer = { userId: string; committee: boolean };

const GROUP_MS = 7 * 60 * 1000;
const URL_RE = /https?:\/\/[^\s<>"']+/g;
const TZ = "Asia/Bangkok";

const trimUrl = (u: string) => u.replace(/[.,;:!?)\]}'"]+$/, "");
const urlsOf = (text: string) => [
  ...new Set((text.match(URL_RE) ?? []).map(trimUrl)),
];

function when(iso: string) {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: TZ });
  const time = d.toLocaleTimeString("th-TH", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
  const now = new Date();
  if (day(d) === day(now)) return `วันนี้ ${time}`;
  if (day(d) === day(new Date(now.getTime() - 864e5))) return `เมื่อวาน ${time}`;
  return `${d.toLocaleDateString("th-TH", { timeZone: TZ, day: "numeric", month: "short", year: "2-digit" })} ${time}`;
}

// ข้อความธรรมดาที่ลิงก์กดได้
function Body({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const url = trimUrl(m[0]);
    const at = m.index ?? 0;
    parts.push(text.slice(last, at));
    parts.push(
      <a key={at} href={url} target="_blank" rel="noopener noreferrer nofollow">
        {url}
      </a>,
    );
    last = at + url.length;
  }
  parts.push(text.slice(last));
  return (
    <p className="msg__body">
      {parts.map((p, i) =>
        typeof p === "string" ? <Fragment key={`t${i}`}>{p}</Fragment> : p,
      )}
    </p>
  );
}

function LinkCards({ text }: { text: string }) {
  const urls = urlsOf(text);
  if (!urls.length) return null;
  return (
    <ul className="msg__links">
      {urls.map((u) => {
        let host = u;
        let path = "";
        try {
          const p = new URL(u);
          host = p.hostname.replace(/^www\./, "");
          path = decodeURI(p.pathname + p.search).replace(/\/$/, "");
        } catch {}
        return (
          <li key={u}>
            <a
              className="linkcard"
              href={u}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              <Icon name="link" className="icon--sm" />
              <span className="linkcard__text">
                <span className="linkcard__host">{host}</span>
                {path ? <span className="linkcard__path">{path}</span> : null}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Composer({
  placeholder,
  onSend,
  pending,
  autoFocus,
}: {
  placeholder: string;
  onSend: (text: string) => Promise<boolean>;
  pending: boolean;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  // ช่องพิมพ์สูงตามข้อความ สูงสุดราว 8 บรรทัด
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
    el.style.overflowY = el.scrollHeight > 220 ? "auto" : "hidden";
  }, [text]);
  useEffect(() => {
    if (autoFocus) box.current?.focus();
  }, [autoFocus]);

  const send = async () => {
    const t = text.trim();
    if (!t || pending) return;
    setText("");
    if (!(await onSend(t))) setText(t);
  };

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <textarea
        ref={box}
        className="composer__input"
        rows={1}
        placeholder={placeholder}
        aria-label={placeholder}
        value={text}
        maxLength={2000}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // ระหว่างพิมพ์ไทยด้วย IME อย่าส่ง
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
      />
      <button
        type="submit"
        className="composer__send"
        disabled={!text.trim() || pending}
        aria-label="ส่ง"
      >
        <Icon name="send" />
      </button>
    </form>
  );
}

export function NotesThread({
  target,
  notes,
  viewer,
  channel,
  compact,
  canPost = true,
  intro = "วางลิงก์แหล่งเรียนรู้ เล่าประสบการณ์ หรือถามรุ่นพี่ได้ สมาชิกทุกคนเห็นข้อความและชื่อผู้ส่ง",
}: {
  target: string;
  notes: Note[];
  viewer: Viewer;
  channel: string;
  compact?: boolean;
  canPost?: boolean; // false = ตั้งโพสต์ใหม่ไม่ได้ แต่ยังตอบในเธรดได้ (ใช้กับประกาศ ซึ่งตั้งได้เฉพาะกรรมการ)
  intro?: string;
}) {
  const router = useRouter();
  const { members, meId } = useRoster();
  const me = members.find((m) => m.id === meId);
  const [shown, addShown] = useOptimistic(notes, (s: Note[], n: Note) => [
    ...s,
    n,
  ]);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [confirm, setConfirm] = useState<number | null>(null);
  const feed = useRef<HTMLOListElement>(null);

  const posts = shown.filter((n) => n.parent_id === null);
  const replies = (id: number) => shown.filter((n) => n.parent_id === id);
  const imageOf = (slug: string | null) =>
    slug ? members.find((m) => m.id === slug)?.image : undefined;

  // เปิดมาแล้วเลื่อนไปข้อความล่าสุด เหมือนห้องแชต
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [posts.length]);

  const send = (body: string, parentId: number | null) =>
    new Promise<boolean>((resolve) =>
      start(async () => {
        setError("");
        addShown({
          id: -Date.now(),
          target,
          parent_id: parentId,
          body,
          author: viewer.userId,
          author_slug: meId,
          author_nick: me?.nick ?? "ฉัน",
          created_at: new Date().toISOString(),
        });
        const res = await addNote({ target, body, parentId });
        if (res.error) {
          setError(res.error);
          resolve(false);
        } else {
          router.refresh();
          resolve(true);
        }
      }),
    );

  const remove = (id: number) =>
    start(async () => {
      setConfirm(null);
      const res = await deleteNote(id);
      if (res.error) setError(res.error);
      else router.refresh();
    });

  const toggle = (id: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const who = (n: Note) =>
    n.author_slug ? (
      <Link href={`/members/${n.author_slug}`} className="msg__who">
        {n.author_nick || "สมาชิก"}
      </Link>
    ) : (
      <span className="msg__who">{n.author_nick || "สมาชิก"}</span>
    );

  const actions = (n: Note, canReply: boolean) => {
    const mine = n.author === viewer.userId || viewer.committee;
    if (n.id < 0) return null;
    return (
      <div className="msg__actions">
        {canReply ? (
          <button
            type="button"
            className="msg__act"
            onClick={() => setOpen((s) => new Set(s).add(n.id))}
            aria-label="ตอบในเธรด"
          >
            <Icon name="reply" className="icon--sm" />
          </button>
        ) : null}
        {mine ? (
          confirm === n.id ? (
            <button
              type="button"
              className="msg__act msg__act--danger"
              onClick={() => remove(n.id)}
              disabled={pending}
            >
              ยืนยันลบ
            </button>
          ) : (
            <button
              type="button"
              className="msg__act"
              onClick={() => setConfirm(n.id)}
              aria-label="ลบข้อความ"
            >
              <Icon name="x" className="icon--sm" />
            </button>
          )
        ) : null}
      </div>
    );
  };

  return (
    <div className={compact ? "chat chat--compact" : "chat"}>
      <ol className="chat__feed" ref={feed}>
        <li className="chat__start">
          <p className="chat__start-text">{intro}</p>
        </li>
        {posts.map((n, i) => {
          const prev = posts[i - 1];
          const cont =
            prev &&
            prev.author === n.author &&
            new Date(n.created_at).getTime() -
              new Date(prev.created_at).getTime() <
              GROUP_MS &&
            !replies(prev.id).length;
          const rs = replies(n.id);
          const isOpen = open.has(n.id);
          return (
            <li
              key={n.id}
              className={`msg${cont ? " msg--cont" : ""}${n.id < 0 ? " is-sending" : ""}`}
            >
              {cont ? (
                <span className="msg__gutter" aria-hidden="true" />
              ) : (
                <Avatar
                  member={{
                    nick: n.author_nick || "?",
                    image: imageOf(n.author_slug),
                  }}
                />
              )}
              <div className="msg__main">
                {cont ? null : (
                  <p className="msg__head">
                    {who(n)}
                    <time
                      className="msg__time"
                      dateTime={n.created_at}
                      suppressHydrationWarning
                    >
                      {when(n.created_at)}
                    </time>
                  </p>
                )}
                <Body text={n.body} />
                <LinkCards text={n.body} />
                {rs.length || isOpen ? (
                  <button
                    type="button"
                    className="msg__thread"
                    onClick={() => toggle(n.id)}
                    aria-expanded={isOpen}
                  >
                    <Icon name="chat" className="icon--sm" />
                    {rs.length ? `${rs.length} คำตอบ` : "เธรด"}
                    <Icon name="chevron" className="icon--sm msg__chev" />
                  </button>
                ) : null}
                {isOpen ? (
                  <div className="thread">
                    {rs.length ? (
                      <ol className="thread__list">
                        {rs.map((r) => (
                          <li
                            key={r.id}
                            className={`msg msg--reply${r.id < 0 ? " is-sending" : ""}`}
                          >
                            <Avatar
                              member={{
                                nick: r.author_nick || "?",
                                image: imageOf(r.author_slug),
                              }}
                            />
                            <div className="msg__main">
                              <p className="msg__head">
                                {who(r)}
                                <time
                                  className="msg__time"
                                  dateTime={r.created_at}
                                  suppressHydrationWarning
                                >
                                  {when(r.created_at)}
                                </time>
                              </p>
                              <Body text={r.body} />
                              <LinkCards text={r.body} />
                            </div>
                            {actions(r, false)}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                    <Composer
                      placeholder={`ตอบ ${n.author_nick || "โพสต์นี้"}`}
                      onSend={(t) => send(t, n.id)}
                      pending={pending}
                      autoFocus
                    />
                  </div>
                ) : null}
              </div>
              {actions(n, true)}
            </li>
          );
        })}
      </ol>
      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}
      {canPost ? (
        <>
          <Composer
            placeholder={`ส่งข้อความใน ${channel}`}
            onSend={(t) => send(t, null)}
            pending={pending}
          />
          <p className="chat__hint">
            Enter เพื่อส่ง Shift+Enter ขึ้นบรรทัดใหม่ วางลิงก์ในข้อความได้
          </p>
        </>
      ) : null}
    </div>
  );
}
