import type { Metadata } from "next";
import { PhotoCard } from "@/components/landing";
import { PubShell } from "@/components/pub-shell";
import { Thai } from "@/components/thai";
import { closesLabel, getOpenEvents } from "@/lib/public-events";
import { getPublicData } from "@/lib/public-data";

// หน้าสาธารณะรวมอีเวนต์ที่แล็บเปิดรับสมัคร (รับสมาชิกใหม่ ค่าย) เปิดดูได้โดยไม่ต้องเข้าสู่ระบบ
// ข้อมูลอ่านจากตาราง open_events ผ่าน lib/public-events.ts กรรมการสร้างและแก้ได้ที่ /manage/events
export const metadata: Metadata = {
  title: "อีเวนต์",
  description: "อีเวนต์ที่ Hardware Laboratory สจล. เปิดรับสมัครในขณะนี้",
};

// วันปิดรับต้องมีผลโดยไม่ต้องรอใครบันทึก จึงสร้างหน้าใหม่อย่างน้อยทุกนาที
export const revalidate = 60;

export default async function EventsPage() {
  const [{ source }, items] = await Promise.all([
    getPublicData(),
    getOpenEvents(),
  ]);

  return (
    <PubShell source={source}>
      <div className="pub-wrap pub-detail">
        <header>
          <h1>อีเวนต์</h1>
          <p className="pub-lede">
            <Thai>อีเวนต์ที่แล็บ เปิดรับสมัคร ในขณะนี้ เช่น รับสมาชิกใหม่ และ ค่ายที่แล็บจัด</Thai>
          </p>
        </header>
        {items.length ? (
          <ul className="pub-events">
            {items.map((e) => {
              const closes = closesLabel(e.closesAt);
              return (
                <li key={e.id}>
                  <PhotoCard
                    href={`/events/${e.slug}`}
                    tags={closes ? [e.tag, closes] : [e.tag]}
                    title={e.title}
                    src={e.cover}
                    hint="รูปปก 16:10"
                    shape="land"
                    sizes="(min-width: 60rem) 26rem, (min-width: 40rem) 50vw, 100vw"
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="pub-note">
            <Thai>ขณะนี้ ยังไม่มีอีเวนต์ ที่เปิดรับสมัคร</Thai>
          </p>
        )}
      </div>
    </PubShell>
  );
}
