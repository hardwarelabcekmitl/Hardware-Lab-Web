import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import Link from "next/link";
import { NeedPerm } from "@/components/committee-only";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { KIND_LABEL, type PostKind } from "@/lib/landing";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "โพสต์" };

// รายการโพสต์ทั้งหมดของแล็บ รวมโพสต์ที่ซ่อนอยู่ สำหรับกรรมการ
type Row = {
  slug: string;
  kind: PostKind;
  title: string;
  tag: string;
  cover: string | null;
  is_public: boolean;
};

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "posts.manage")) return <NeedPerm label={PERMS["posts.manage"]} />;
  const { saved, deleted } = await searchParams;

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("activities")
    .select("*")
    .order("sort")
    .order("created_at", { ascending: false });
  // select("*") ใช้ได้ทั้งก่อนและหลังรัน 0004 (ก่อนรันจะไม่มีช่อง kind)
  const rows = ((data ?? []) as Row[]).map((r) => ({
    ...r,
    kind: r.kind ?? "activity",
  }));

  return (
    <div className="stack stack--full">
      <section className="card">
        <CardHead page title="โพสต์">
          <Link className="btn btn--primary" href="/manage/posts/new">
            <Icon name="pencil" />
            สร้างโพสต์
          </Link>
        </CardHead>
        <p className="lede">
          กิจกรรมและผลงานขึ้นในหน้าแรกของแล็บ ส่วนโพสต์ชนิดรางวัลขึ้นใน Hall of Fame
        </p>
        {saved ? (
          <p className="form__ok" role="status">
            บันทึกแล้ว <Link href={`/activities/${saved}`}>เปิดดูหน้าโพสต์</Link>
          </p>
        ) : null}
        {deleted ? (
          <p className="form__ok" role="status">
            ลบโพสต์แล้ว
          </p>
        ) : null}
        {error ? (
          <p className="form__error">
            โหลดรายการไม่ได้: {error.message} (รัน 0004_posts.sql แล้วหรือยัง)
          </p>
        ) : null}
      </section>

      <section className="card">
        {rows.length ? (
          <ul className="post-list">
            {rows.map((r) => (
              <li key={r.slug}>
                <Link className="post-row" href={`/manage/posts/${r.slug}`}>
                  <span className="post-row__thumb">
                    {r.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.cover} alt="" loading="lazy" />
                    ) : (
                      <Icon name="image" />
                    )}
                  </span>
                  <span className="post-row__main">
                    <span className="post-row__title">{r.title}</span>
                    <span className="chips">
                      <span className="chip">
                        {KIND_LABEL[r.kind] ?? r.kind}
                      </span>
                      <span className="chip">{r.tag}</span>
                      {r.is_public ? null : (
                        <span className="chip chip--want">ซ่อนอยู่</span>
                      )}
                    </span>
                  </span>
                  <Icon name="chevron" className="post-row__go" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <h3>ยังไม่มีโพสต์</h3>
            <p>กดสร้างโพสต์ เพื่อเพิ่มกิจกรรม ผลงาน หรือรางวัล</p>
          </div>
        )}
      </section>
    </div>
  );
}
