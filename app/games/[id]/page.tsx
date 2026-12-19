import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/landing";
import { PubShell } from "@/components/pub-shell";
import { GAME_LEVEL, minutesLabel, playersLabel } from "@/lib/game-format";
import { getPublicData } from "@/lib/public-data";
import { getPublicGame } from "@/lib/public-games";

// หน้าของบอร์ดเกมหนึ่งเกม เปิดดูได้โดยไม่ต้องเข้าสู่ระบบ ใช้เป็นปลายทางของ QR ที่ติดบนกล่องได้
type Props = { params: Promise<{ id: string }> };
export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const game = await getPublicGame(id);
  return { title: game?.name ?? "ไม่พบหน้านี้" };
}

export default async function GamePage({ params }: Props) {
  const { id } = await params;
  const [{ source }, game] = await Promise.all([
    getPublicData(),
    getPublicGame(id),
  ]);
  if (!game) notFound();
  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/games">
          <Icon name="arrow" className="icon--flip" />
          บอร์ดเกม
        </Link>
        <div className="pub-game">
          <Photo
            src={game.photo}
            alt={`กล่องเกม ${game.name}`}
            hint="รูปกล่องเกม 1:1"
            shape="square"
            sizes="(min-width: 48rem) 24rem, 100vw"
            priority
          />
          <div className="pub-game__info">
            <h1>{game.name}</h1>
            <dl className="pub-game__facts">
              <div>
                <dt>ผู้เล่น</dt>
                <dd>{playersLabel(game)}</dd>
              </div>
              <div>
                <dt>เวลาเล่น</dt>
                <dd>{minutesLabel(game.minutes)}</dd>
              </div>
              <div>
                <dt>ระดับ</dt>
                <dd>{GAME_LEVEL[game.level]}</dd>
              </div>
              {game.language ? (
                <div>
                  <dt>ภาษา</dt>
                  <dd>{game.language}</dd>
                </div>
              ) : null}
              {game.copies > 1 ? (
                <div>
                  <dt>จำนวน</dt>
                  <dd>{game.copies} ชุด</dd>
                </div>
              ) : null}
            </dl>
            {game.tags.length ? (
              <p className="pub-meta">
                {game.tags.map((t) => (
                  <span key={t} className="pub-pill">
                    {t}
                  </span>
                ))}
              </p>
            ) : null}
            {game.summary ? (
              <p className="pub-game__sum">{game.summary}</p>
            ) : null}
            {game.rulesUrl ? (
              <a
                className="btn"
                href={game.rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                ดูวิธีเล่น
                <Icon name="arrow" />
              </a>
            ) : null}
          </div>
        </div>
      </article>
    </PubShell>
  );
}
