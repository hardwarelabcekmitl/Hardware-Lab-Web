import type { Metadata } from "next";
import { CommitteeOnly } from "@/components/committee-only";
import { PostForm } from "@/components/post-form";
import { getMember } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "สร้างโพสต์" };

export default async function NewPostPage() {
  const member = await getMember();
  if (member?.role !== "committee") return <CommitteeOnly />;
  return <PostForm canUpload={hasSupabase} />;
}
