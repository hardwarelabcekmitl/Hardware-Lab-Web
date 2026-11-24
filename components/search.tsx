"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getSearchExtras, type SearchExtra } from "@/app/(app)/search-actions";
import { useCatalog } from "@/components/catalog";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import type { Course } from "@/lib/courses";
import { ALL_TRACKS } from "@/lib/derive";
import { allPages } from "@/lib/nav";
import { ROOT_ID } from "@/lib/roadmaps";

// ค้นหารวมทั้งเว็บ: หน้า สมาชิก ทักษะ สาย หัวข้อในสาย วิชา รอบสอน งาน และปฏิทิน
// เปิดด้วยปุ่มแว่นขยายในแถบบน หรือกด / หรือ Ctrl+K (Cmd+K บน Mac) เลือกด้วยลูกศรขึ้นลงแล้วกด Enter
// รายวิชา (ไฟล์ใหญ่) กับรอบสอน งาน ปฏิทิน โหลดตอนเปิดช่องค้นหาครั้งแรก
type Hit = { group: string; label: string; sub?: string; href: string };
const PER_GROUP = 5;

export function Search({ committee }: { committee: boolean }) {
  const router = useRouter();
  const { members } = useRoster();
  const catalog = useCatalog();
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [courses, setCourses] = useState<{
    list: Course[];
    name: (c: Course) => string;
  } | null>(null);
  const [extras, setExtras] = useState<SearchExtra[] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const el = dlg.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      input.current?.focus();
      if (!courses)
        import("@/lib/courses")
          .then((m) => setCourses({ list: m.COURSES, name: m.courseName }))
          .catch(() => {});
      if (!extras)
        getSearchExtras()
          .then(setExtras)
          .catch(() => setExtras([]));
    }
    if (!open && el.open) el.close();
  }, [open, courses, extras]);

  const hits = useMemo<Hit[]>(() => {
    const text = q.trim().toLowerCase();
    const pages: Hit[] = allPages(committee).map((p) => ({
      group: "หน้า",
      label: p.label,
      sub: p.group || undefined,
      href: p.href,
    }));
    if (!text) return pages;
    const has = (...parts: (string | undefined)[]) =>
      parts.some((p) => p?.toLowerCase().includes(text));
    const take = (list: Hit[]) => list.slice(0, PER_GROUP);
    return [
      ...take(pages.filter((p) => has(p.label, p.sub))),
      ...take(
        members
          .filter((m) => has(m.nick))
          .map((m) => ({
            group: "สมาชิก",
            label: m.nick,
            sub: m.year,
            href: `/members/${m.id}`,
          })),
      ),
      ...take(
        catalog.skills
          .filter((s) => has(s.name))
          .map((s) => ({
            group: "ทักษะ",
            label: s.name,
            sub:
              s.group === "basic"
                ? "พื้นฐาน ดูสมาชิกที่ทำได้"
                : "เฉพาะทาง ดูสมาชิกที่ทำได้",
            href: `/members?skill=${s.id}&rel=can`,
          })),
      ),
      ...take(
        ALL_TRACKS.filter((t) => has(t.name, t.group)).map((t) => ({
          group: "สาย",
          label: t.name,
          sub: t.group,
          href: `/tracks/${t.id}`,
        })),
      ),
      ...take(
        ALL_TRACKS.flatMap((t) =>
          (catalog.maps[t.id]?.nodes ?? [])
            .filter((n) => n.id !== ROOT_ID && has(n.name))
            .map((n) => ({
              group: "หัวข้อในสาย",
              label: n.name,
              sub: t.name,
              href: `/tracks/${t.id}`,
            })),
        ),
      ),
      ...take(
        (courses?.list ?? [])
          .filter((c) => c.code.includes(text) || has(c.en, c.th))
          .map((c) => ({
            group: "วิชา",
            label: courses!.name(c),
            sub: c.code,
            href: `/courses/${c.code}`,
          })),
      ),
      ...["รอบสอน", "งาน", "ปฏิทิน"].flatMap((g) =>
        take((extras ?? []).filter((x) => x.group === g && has(x.label))),
      ),
    ];
  }, [q, committee, members, catalog, courses, extras]);

  const close = () => {
    setOpen(false);
    setQ("");
    setActive(0);
  };
  const go = (h: Hit) => {
    close();
    router.push(h.href);
  };
  const current = Math.min(active, Math.max(hits.length - 1, 0));

  return (
    <>
      <button
        type="button"
        className="ibtn"
        onClick={() => setOpen(true)}
        aria-label="ค้นหา"
        title="ค้นหา (กด /)"
      >
        <Icon name="search" />
      </button>
      <dialog
        className="dialog dialog--search"
        ref={dlg}
        aria-label="ค้นหา"
        onClose={close}
      >
        <div className="search">
          <label className="search__box">
            <Icon name="search" />
            <span className="visually-hidden">ค้นหา</span>
            <input
              ref={input}
              type="search"
              value={q}
              placeholder="ค้นหาคน ทักษะ วิชา รอบสอน งาน"
              role="combobox"
              aria-expanded="true"
              aria-controls="search-results"
              aria-activedescendant={
                hits.length ? `search-hit-${current}` : undefined
              }
              autoComplete="off"
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive(Math.min(current + 1, hits.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive(Math.max(current - 1, 0));
                } else if (e.key === "Enter" && hits[current]) {
                  e.preventDefault();
                  go(hits[current]);
                }
              }}
            />
            <button
              type="button"
              className="ibtn ibtn--plain"
              onClick={close}
              aria-label="ปิดการค้นหา"
            >
              <Icon name="x" />
            </button>
          </label>
          <ul
            className="search__list"
            id="search-results"
            role="listbox"
            aria-label="ผลการค้นหา"
          >
            {hits.map((h, i) => (
              <li
                key={`${h.group}-${h.href}-${h.label}-${i}`}
                role="presentation"
              >
                {i === 0 || hits[i - 1].group !== h.group ? (
                  <p className="search__group">{h.group}</p>
                ) : null}
                <button
                  type="button"
                  id={`search-hit-${i}`}
                  role="option"
                  aria-selected={i === current}
                  className={
                    i === current ? "search__hit is-active" : "search__hit"
                  }
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(h)}
                  ref={
                    i === current
                      ? (el) => el?.scrollIntoView({ block: "nearest" })
                      : undefined
                  }
                >
                  <span className="search__label">{h.label}</span>
                  {h.sub ? <span className="search__sub">{h.sub}</span> : null}
                </button>
              </li>
            ))}
          </ul>
          {q.trim() && !hits.length ? (
            <p className="search__none">
              ไม่พบ &quot;{q.trim()}&quot; ลองใช้คำที่สั้นลง หรือค้นด้วยชื่อเล่น รหัสวิชา
              ชื่อทักษะ
            </p>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
