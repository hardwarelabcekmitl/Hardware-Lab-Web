import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import { NeedPerm } from "@/components/committee-only";
import { EventForm } from "@/components/event-form";
import { getMember } from "@/lib/auth";
import { holdersOf } from "@/lib/roles";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "สร้างอีเวนต์" };

export default async function NewEventPage() {
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage")) return <NeedPerm label={PERMS["events.manage"]} />;
  return <EventForm canUpload={hasSupabase} managers={await holdersOf("events.manage")} />;
}
