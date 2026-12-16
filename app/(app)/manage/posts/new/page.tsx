import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import { NeedPerm } from "@/components/committee-only";
import { PostForm } from "@/components/post-form";
import { getMember } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "สร้างโพสต์" };

export default async function NewPostPage() {
  const member = await getMember();
  if (!member || !can(member.perms, "posts.manage")) return <NeedPerm label={PERMS["posts.manage"]} />;
  return <PostForm canUpload={hasSupabase} />;
}
