import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { NeedPerm } from "@/components/committee-only";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { GAME_LEVEL, minutesLabel, playersLabel } from "@/lib/game-format";
import { getAdminGames } from "@/lib/games";
import { can, PERMS } from "@/lib/permissions";

export const metadata: Metadata = { title: "บอร์ดเกม" };

// คลังบอร์ดเกมสำหรับคนที่มีสิทธิ์ games.manage: รายการทั้งหมดรวมที่ซ่อน และ QR ของหน้าสาธารณะสำหรับพิมพ์
// คนนอกเห็นที่หน้า /games (lib/public-games.ts)

// เส้นทางของจุดดำใน QR หนึ่งจุดต่อหนึ่งหน่วย เว้นขอบขาว 4 หน่วยรอบด้านตามมาตรฐาน เครื่องสแกนจึงอ่านได้
function qrPath(text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (modules.data[y * n + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return { d, size: n + 8 };
}

export default async function ManageGamesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "games.manage"))
    return <NeedPerm label={PERMS["games.manage"]} />;
  const [{ saved, deleted }, { items, error }, head] = await Promise.all([
    searchParams,
    getAdminGames(),
    headers(),
  ]);
  const host = head.get("x-forwarded-host") ?? head.get("host") ?? "";
  const proto =
    head.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/games`;
  const qr = qrPath(url);
  // ไฟล์สำหรับพิมพ์: ดำบนขาวล้วน ไม่ขึ้นกับสีของเว็บ
  const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${qr.size} ${qr.size}" width="1024" height="1024"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${qr.d}"/></svg>`;
  const shown = items.filter((g) => g.isPublic).length;

  return (
    <div className="stack stack--full">
      <section className="card">
        <CardHead page title="คลังบอร์ดเกม">
          <span className="gf__acts gf__acts--head">
            <Link className="btn" href="/games">
              ดูหน้าบอร์ดเกม
            </Link>
            <Link className="btn btn--primary" href="/manage/games/new">
              <Icon name="plus" />
              เพิ่มเกม
            </Link>
          </span>
        </CardHead>
        <p className="lede">
          เกมที่แสดงในหน้าบอร์ดเกม เปิดดูได้โดยไม่ต้องเข้าสู่ระบบ ตอนนี้แสดง {shown} จาก{" "}
          {items.length} เกม
        </p>
        {saved ? (
          <p className="form__ok" role="status">
            บันทึกแล้ว
          </p>
        ) : null}
        {deleted ? (
          <p className="form__ok" role="status">
            ลบเกมแล้ว
          </p>
        ) : null}
        {error ? (
          <p className="form__error">
            โหลดรายการไม่ได้: {error} (รัน 0025_board_games.sql แล้วหรือยัง)
          </p>
        ) : null}
      </section>

      <section className="card">
        {items.length ? (
          <ul className="post-list">
            {items.map((g) => (
              <li key={g.id}>
                <Link className="post-row" href={`/manage/games/${g.id}`}>
                  <span className="post-row__thumb">
                    {g.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.photo} alt="" loading="lazy" />
                    ) : (
                      <Icon name="image" />
                    )}
                  </span>
                  <span className="post-row__main">
                    <span className="post-row__title">{g.name}</span>
                    <span className="chips">
                      {!g.isPublic ? (
                        <span className="chip chip--want">ซ่อนอยู่</span>
                      ) : null}
                      <span className="chip">{playersLabel(g)}</span>
                      <span className="chip">{minutesLabel(g.minutes)}</span>
                      <span className="chip">{GAME_LEVEL[g.level]}</span>
                      {g.tags.map((t) => (
                        <span key={t} className="chip">
                          {t}
                        </span>
                      ))}
                    </span>
                  </span>
                  <Icon name="chevron" className="post-row__go" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <h3>ยังไม่มีบอร์ดเกมในคลัง</h3>
            <p>เพิ่มได้ที่ปุ่มเพิ่มเกม ใส่ชื่อ จำนวนผู้เล่น เวลาเล่น และรูปกล่อง</p>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="gqr-title">
        <CardHead title="QR ของหน้าบอร์ดเกม" id="gqr-title" />
        <div className="gqr">
          <svg
            className="gqr__code"
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            role="img"
            aria-label={`QR ไปที่ ${url}`}
          >
            <path d={qr.d} />
          </svg>
          <div className="gqr__text">
            <span className="gqr__url">{url}</span>
            <p className="field__help">
              สแกนแล้วเปิดหน้าบอร์ดเกม ไม่ต้องเข้าสู่ระบบ QR นี้ผูกกับที่อยู่เว็บด้านบน
              ถ้าเว็บเปลี่ยนโดเมน ต้องดาวน์โหลดและพิมพ์ใหม่
            </p>
            <a
              className="btn"
              href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(file)}`}
              download="qr-board-games.svg"
            >
              <Icon name="download" />
              ดาวน์โหลดไฟล์สำหรับพิมพ์
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
