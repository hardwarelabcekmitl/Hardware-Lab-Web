import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/apply-form";
import { Gallery } from "@/components/gallery";
import { Icon } from "@/components/icons";
import { PubShell } from "@/components/pub-shell";
import { RichText } from "@/components/rich-text";
import { Thai } from "@/components/thai";
import { isAccepting } from "@/lib/open-event-format";
import { getPublicData } from "@/lib/public-data";
import { closesLabel, getPublicEvent } from "@/lib/public-events";

// หน้าอีเวนต์หนึ่งรายการพร้อมฟอร์มสมัคร เปิดดูและสมัครได้โดยไม่ต้องเข้าสู่ระบบ
// อีเวนต์ที่ปิดรับแล้วยังเปิดหน้าได้ แต่ไม่มีฟอร์ม รูปและลิงก์ที่กรรมการแทรกอยู่ในรายละเอียด แสดงด้วย RichText
type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEvent(slug);
  if (!event) return { title: "ไม่พบหน้านี้" };
  return {
    title: event.title,
    description: `${event.title} อีเวนต์ของ Hardware Laboratory สจล.`,
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const [{ source }, event] = await Promise.all([
    getPublicData(),
    getPublicEvent(slug),
  ]);
  if (!event) notFound();
  const open = isAccepting(event);
  const closes = closesLabel(event.closesAt);
  return (
    <PubShell source={source}>
      <article className="pub-wrap pub-detail">
        <Link className="pub-back" href="/events">
          <Icon name="arrow" className="icon--flip" />
          อีเวนต์
        </Link>
        <header className="pub-detail__head">
          <p className="pub-meta">
            <span className="pub-pill">{event.tag}</span>
            <span className="pub-pill">{open ? closes ?? "เปิดรับสมัคร" : "ปิดรับสมัครแล้ว"}</span>
            {event.kmitlOnly ? <span className="pub-pill">เฉพาะนักศึกษา KMITL</span> : null}
          </p>
          <h1>{event.title}</h1>
        </header>
        {event.cover ? <Gallery images={[event.cover]} title={event.title} /> : null}
        {event.detail.trim() ? <RichText text={event.detail} thai /> : null}

        <section className="glass pub-apply" aria-labelledby="apply-h">
          <h2 id="apply-h">สมัคร</h2>
          {open ? (
            event.fields.length ? (
              <ApplyForm
                eventId={event.id}
                fields={event.fields}
                kmitlOnly={event.kmitlOnly}
                onePerAccount={event.onePerAccount}
                allowEdit={event.allowEdit}
                doneMessage={event.doneMessage}
              />
            ) : (
              <p className="pub-note">
                <Thai>อีเวนต์นี้ ยังไม่เปิดฟอร์มสมัคร</Thai>
              </p>
            )
          ) : (
            <p className="pub-note">
              <Thai>อีเวนต์นี้ ปิดรับสมัครแล้ว</Thai>
            </p>
          )}
        </section>
      </article>
    </PubShell>
  );
}
