import type { Metadata } from "next";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { getPublicData } from "@/lib/public-data";
import { getPublicGames } from "@/lib/public-games";
import { GamesClient } from "./games-client";

// หน้าสาธารณะรวมบอร์ดเกมของแล็บ เปิดดูได้โดยไม่ต้องเข้าสู่ระบบ (ปลายทางของ QR ที่ติดไว้ที่แล็บ)
// ข้อมูลอ่านจากตาราง board_games ผ่าน lib/public-games.ts แก้รายการได้ที่ /manage/games
// หน้านี้ไม่มีลิงก์จากหน้าแล็บ ( / ) เพราะหน้าแล็บมีไว้ให้คนนอกและลูกค้าดูงานของแล็บ
export const metadata: Metadata = {
  title: "บอร์ดเกม",
  description:
    "บอร์ดเกมที่ Hardware Laboratory สจล. มี ค้นหาตามจำนวนผู้เล่น เวลา และแนวเกม",
};
export const revalidate = 300;

export default async function GamesPage() {
  const [{ source }, games] = await Promise.all([
    getPublicData(),
    getPublicGames(),
  ]);
  return (
    <PubShell source={source}>
      <div className="pub-wrap pub-detail">
        <header>
          <h1>บอร์ดเกม</h1>
          <p className="pub-lede">
            <Thai>บอร์ดเกมที่แล็บมี เลือกจำนวนผู้เล่น และเวลาที่มี เพื่อหาเกมที่เล่นได้</Thai>
          </p>
        </header>
        {games.length ? (
          <GamesClient games={games} />
        ) : (
          <p className="pub-note">
            <Thai>ขณะนี้ ยังไม่มีบอร์ดเกม ในรายการ</Thai>
          </p>
        )}
      </div>
    </PubShell>
  );
}
