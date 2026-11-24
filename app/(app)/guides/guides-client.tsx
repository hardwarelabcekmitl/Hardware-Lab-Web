"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { CardHead } from "@/components/ui";
import {
  GUIDE_KIND,
  aboutLabel,
  type Guide,
  type GuideKind,
} from "@/lib/guide-format";

const KINDS = Object.keys(GUIDE_KIND) as GuideKind[];

// รายการคู่มือ ค้นด้วยคำ และกรองตามชนิด about = กรองเฉพาะคู่มือของเรื่องหนึ่ง (มาจากลิงก์ในหน้าพื้นฐานหรือหน้างาน)
export function GuidesClient({
  items,
  about,
  projects,
  dates,
  dbError,
}: {
  items: Guide[];
  about: string | null;
  projects: Record<number, string>;
  dates: Record<number, string>; // วันที่แก้ล่าสุดแบบไทย จัดรูปจากเซิร์ฟเวอร์
  dbError?: string;
}) {
  const catalog = useCatalog();
  const { members } = useRoster();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<GuideKind | "all">("all");
  const nick = (slug: string | null) =>
    slug ? (members.find((m) => m.id === slug)?.nick ?? "") : "";

  const scoped = useMemo(
    () => (about ? items.filter((g) => g.about === about) : items),
    [items, about],
  );
  const shown = useMemo(() => {
    const text = q.trim().toLowerCase();
    return scoped.filter(
      (g) =>
        (kind === "all" || g.kind === kind) &&
        (!text ||
          [g.title, g.summary, aboutLabel(catalog, g.about, projects)].some(
            (x) => x.toLowerCase().includes(text),
          )),
    );
  }, [scoped, q, kind, catalog, projects]);
  const newHref = about
    ? `/guides/new?about=${encodeURIComponent(about)}`
    : "/guides/new";

  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>คู่มือ</h1>
            <p className="lede">
              วิธีทำ บทเรียนจากงาน และคู่มือของแล็บ สมาชิกทุกคนเขียนได้
              เพื่อให้ความรู้ไม่หายไปกับรุ่นที่จบ
            </p>
          </div>
        </div>
        <Link className="btn btn--primary" href={newHref}>
          <Icon name="pencil" />
          เขียนคู่มือ
        </Link>
      </section>

      {dbError ? (
        <p className="form__error" role="alert">
          {dbError}
        </p>
      ) : null}

      {items.length === 0 && !dbError ? (
        <section className="card">
          <div className="empty">
            <h3>ยังไม่มีคู่มือ</h3>
            <p>
              เริ่มจากเรื่องที่เพิ่งทำเสร็จและยังจำขั้นตอนได้ เช่น วิธีตั้งค่าเครื่องมือที่ใช้ในแล็บ
              หรือบทเรียนจากงานล่าสุด ฟอร์มมีโครงหัวข้อให้ ไม่ต้องเริ่มจากหน้าว่าง
            </p>
          </div>
        </section>
      ) : (
        <section className="card" aria-labelledby="guides-title">
          <CardHead title="รายการคู่มือ" id="guides-title">
            <span className="count">{shown.length}</span>
          </CardHead>
          {about ? (
            <p className="hint glist__scope">
              แสดงเฉพาะคู่มือของ {aboutLabel(catalog, about, projects)}{" "}
              <Link href="/guides">ดูทั้งหมด</Link>
            </p>
          ) : null}
          <div className="glist__tools">
            <label className="searchbox">
              <Icon name="search" />
              <input
                type="search"
                value={q}
                placeholder="ค้นชื่อคู่มือหรือเรื่อง"
                aria-label="ค้นคู่มือ"
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <div className="seg" role="radiogroup" aria-label="ชนิดของคู่มือ">
              {(["all", ...KINDS] as const).map((k) => (
                <label key={k} className="seg__opt">
                  <input
                    type="radio"
                    name="guide-kind-filter"
                    checked={kind === k}
                    onChange={() => setKind(k)}
                  />
                  <span>{k === "all" ? "ทั้งหมด" : GUIDE_KIND[k]}</span>
                </label>
              ))}
            </div>
          </div>
          {shown.length ? (
            <ul className="rows">
              {shown.map((g) => (
                <li key={g.id}>
                  <Link className="rowlink" href={`/guides/${g.id}`}>
                    <Icon name="book" className="icon--sm" />
                    <span className="rowlink__text">
                      <span>{g.title}</span>
                      {g.summary ? (
                        <span className="rowlink__sub">{g.summary}</span>
                      ) : null}
                      <span className="glist__meta">
                        <span className="chip">{GUIDE_KIND[g.kind]}</span>
                        {g.audience === "committee" ? (
                          <span className="chip">เฉพาะกรรมการ</span>
                        ) : null}
                        {g.about ? (
                          <span className="chip">
                            {aboutLabel(catalog, g.about, projects)}
                          </span>
                        ) : null}
                        <span>
                          {nick(g.author) ? `โดย ${nick(g.author)} ` : ""}
                          แก้ล่าสุด {dates[g.id]}
                        </span>
                      </span>
                    </span>
                    <Icon name="arrow" className="icon--sm rowlink__go" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash">ไม่พบคู่มือที่ตรงกับตัวกรอง</p>
          )}
        </section>
      )}
    </div>
  );
}
