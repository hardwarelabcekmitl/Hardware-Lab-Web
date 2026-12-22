import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NeedPerm } from "@/components/committee-only";
import { EventForm } from "@/components/event-form";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { getAdminEvent } from "@/lib/open-events";
import { holdersOf } from "@/lib/roles";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "แก้อีเวนต์" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

// แก้อีเวนต์ และทางไปดูใบสมัคร
export default async function EditEventPage({ params, searchParams }: Props) {
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage")) return <NeedPerm label={PERMS["events.manage"]} />;
  const { id } = await params;
  const { saved } = await searchParams;
  const event = await getAdminEvent(id);
  if (!event) notFound();

  return (
    <div className="stack stack--full">
      <section className="card">
        <CardHead title="ใบสมัคร">
          <span className="count">{event.responses}</span>
          <Link className="btn" href={`/manage/events/${id}/responses`}>
            ดูใบสมัคร
          </Link>
        </CardHead>
        {saved ? (
          <p className="form__ok" role="status">
            บันทึกแล้ว{" "}
            {event.isPublic ? (
              <Link href={`/events/${event.slug}`}>เปิดดูหน้าอีเวนต์</Link>
            ) : (
              "อีเวนต์นี้ยังเป็นร่าง บุคคลทั่วไปยังไม่เห็น"
            )}
          </p>
        ) : (
          <p className="hint">
            {event.isPublic ? (
              <Link href={`/events/${event.slug}`}>เปิดดูหน้าอีเวนต์</Link>
            ) : (
              "อีเวนต์นี้ยังเป็นร่าง บุคคลทั่วไปยังไม่เห็น"
            )}
          </p>
        )}
      </section>
      <EventForm
        initial={event}
        responses={event.responses}
        canUpload={hasSupabase}
        managers={await holdersOf("events.manage")}
      />
    </div>
  );
}
