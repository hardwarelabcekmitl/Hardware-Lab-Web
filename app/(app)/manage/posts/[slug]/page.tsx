import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import { notFound } from "next/navigation";
import { NeedPerm } from "@/components/committee-only";
import { PostForm, type PostInitial } from "@/components/post-form";
import { getMember } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "แก้โพสต์" };

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "posts.manage")) return <NeedPerm label={PERMS["posts.manage"]} />;
  const { slug } = await params;

  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("activities")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) notFound();

  const initial: PostInitial = {
    slug: data.slug,
    kind: data.kind ?? "activity",
    title: data.title,
    tag: data.tag,
    event: data.event ?? "",
    client: data.client ?? "",
    date: data.date_text ?? "",
    detail: data.detail ?? "",
    cover: data.cover ?? "",
    gallery: data.gallery ?? [],
    isPublic: data.is_public,
  };
  return <PostForm canUpload={hasSupabase} initial={initial} />;
}
