// ชิ้นส่วนที่ใช้ซ้ำทุกหน้า ไม่มี state จึงใช้ได้ทั้งใน server และ client component
// ชื่อ class ทั้งหมดอยู่ใน app/styles/app.css ห้ามใส่สีหรือฟอนต์ตรง ๆ ในไฟล์นี้
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LEVELS, type Level, type Member, type Skill } from "@/lib/data";
import { initial, trackName, type GapRow, verifiedLevel } from "@/lib/derive";
import { Icon } from "./icons";

// ระดับทักษะแต่ละขั้นมีไอคอนและสีของตัวเอง
const LV = [
  { cls: "none", icon: "circle" },
  { cls: "learning", icon: "sprout" },
  { cls: "can", icon: "check" },
  { cls: "teach", icon: "cap" },
] as const;
export const levelIcon = (lv: Level) => LV[lv].icon;

// รูปจากการ์ดหน้าสาธารณะ ไม่มีรูปจะแสดงตัวอักษรแรกของชื่อเล่น
export function Avatar({
  member,
  large,
}: {
  member: { nick: string; image?: string };
  large?: boolean;
}) {
  const cls = `avatar${large ? " avatar--lg" : ""}${member.image ? " avatar--photo" : ""}`;
  return (
    <span className={cls} aria-hidden="true">
      {member.image ? (
        <Image
          src={member.image}
          alt=""
          fill
          sizes={large ? "64px" : "40px"}
          unoptimized={member.image.startsWith("http")}
        />
      ) : (
        initial(member.nick)
      )}
    </span>
  );
}

// วงแหวนความคืบหน้า มีตัวเลขกำกับเสมอ
export function Ring({
  n,
  total,
  label,
}: {
  n: number;
  total: number;
  label?: string;
}) {
  return (
    <span className="ring">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle className="ring__track" cx="12" cy="12" r="9" />
        {n > 0 && (
          <circle
            className="ring__bar"
            cx="12"
            cy="12"
            r="9"
            pathLength={100}
            strokeDasharray={`${Math.round((100 * n) / total)} 100`}
            transform="rotate(-90 12 12)"
          />
        )}
      </svg>
      {n}/{total}
      {label ? ` ${label}` : ""}
    </span>
  );
}

// verified: true = ระดับนี้ผ่านการตรวจของกรรมการ, false = สมาชิกระบุเอง, ไม่ใส่ = ไม่แสดงที่มา
export function LevelPill({ lv, verified }: { lv: Level; verified?: boolean }) {
  return (
    <span className="lvwrap">
      <span className={`lv lv--${LV[lv].cls}`}>
        <Icon name={LV[lv].icon} className="icon--sm" />
        {LEVELS[lv]}
      </span>
      {verified === undefined ? null : (
        <span className={verified ? "lvsrc lvsrc--ok" : "lvsrc"}>
          {verified ? "รับรองแล้ว" : "ระบุเอง"}
        </span>
      )}
    </span>
  );
}

// กรอบเส้นประ บอกว่าส่วนนี้วางโครงไว้แล้วแต่ยังไม่ได้ต่อการทำงานจริง
export function Stub({ children }: { children: ReactNode }) {
  return (
    <p className="stub">
      <Icon name="circle" className="icon--sm" />
      <span>{children}</span>
    </p>
  );
}

// page = การ์ดใบนี้เป็นหัวของหน้า ชื่อจึงเป็น h1 (ทุกหน้าต้องมี h1 หนึ่งตัว) ไม่ใส่ = หัวของส่วนย่อย เป็น h2
export function CardHead({
  title,
  id,
  page,
  children,
}: {
  title: ReactNode;
  id?: string;
  page?: boolean;
  children?: ReactNode;
}) {
  const Tag = page ? "h1" : "h2";
  return (
    <div className="card__head">
      <Tag id={id}>{title}</Tag>
      {children}
    </div>
  );
}

export function MoreLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link className="more-link" href={href}>
      {children}
      <Icon name="arrow" className="icon--sm" />
    </Link>
  );
}

export function PersonRow({ member }: { member: Member }) {
  return (
    <li>
      <Link className="person" href={`/members/${member.id}`}>
        <Avatar member={member} />
        <span>
          <span className="person__name">{member.nick}</span>
          <span className="person__meta">
            {member.year}
            {member.track ? ` สาย ${trackName(member.track)}` : ""}
          </span>
        </span>
      </Link>
    </li>
  );
}

// ป้ายทักษะไม่เกินสองอัน แล้วบอกว่ามีอีกกี่เรื่อง ทักษะที่กำลังกรองอยู่ขึ้นก่อน
export function SkillChips({
  list,
  kind,
  first,
  member,
}: {
  list: Skill[];
  kind: "teach" | "want";
  first?: string;
  member: Member;
}) {
  if (!list.length) return <span className="dash">-</span>;
  // เรื่องที่สอนได้: ที่กรรมการรับรองแล้วขึ้นก่อน เป็นชิปทึบมีเครื่องหมายถูก ที่ระบุเองเป็นชิปเส้นขอบ
  const sure = (s: Skill) =>
    kind === "teach" && verifiedLevel(member, s.id) === 3;
  const rest = list
    .filter((s) => s.id !== first)
    .sort((a, b) => Number(sure(b)) - Number(sure(a)));
  const ordered = [...list.filter((s) => s.id === first), ...rest];
  return (
    <span className="chips">
      {ordered.slice(0, 2).map((s) => (
        <span
          key={s.id}
          className={`chip chip--${kind}${kind === "teach" && !sure(s) ? " chip--claim" : ""}`}
          title={
            kind === "teach"
              ? sure(s)
                ? "กรรมการรับรองแล้ว"
                : "สมาชิกระบุเอง"
              : undefined
          }
        >
          {sure(s) ? <Icon name="check" className="icon--sm" /> : null}
          {s.name}
        </span>
      ))}
      {ordered.length > 2 && (
        <Link
          className="chip chip--more"
          href={`/members/${member.id}`}
          aria-label={`+${ordered.length - 2} อีก ${ordered.length - 2} เรื่อง ดูทั้งหมดในโปรไฟล์ของ${member.nick}`}
        >
          +{ordered.length - 2}
        </Link>
      )}
    </span>
  );
}

export function GapLegend() {
  return (
    <ul className="legend" aria-label="ความหมายของแถบ">
      <li>
        <Icon name="heart" className="icon--sm ico-want" />
        อยากเรียน
      </li>
      <li>
        <Icon name="cap" className="icon--sm ico-teach" />
        สอนได้
      </li>
    </ul>
  );
}

function GapBar({
  n,
  max,
  kind,
}: {
  n: number;
  max: number;
  kind: "want" | "teach";
}) {
  return (
    <span className="gap__row">
      <Icon
        name={kind === "teach" ? "cap" : "heart"}
        className={`icon--sm ico-${kind}`}
      />
      <span className={`gap__bar gap__bar--${kind}`}>
        <i style={{ width: `${Math.round((100 * n) / max)}%` }} />
      </span>
      <span className="gap__n">{n}</span>
    </span>
  );
}

// แถบคนอยากเรียนเทียบกับคนสอนได้ ถ้าส่ง onPick มาจะเป็นปุ่ม (ใช้ในหน้าสมาชิก) ไม่อย่างนั้นเป็นลิงก์ไปหน้าสมาชิก
export function GapList({
  rows,
  onPick,
}: {
  rows: GapRow[];
  onPick?: (skillId: string) => void;
}) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.want, r.teach)));
  return (
    <ol className="gap-list">
      {rows.map((r) => {
        const label = `${r.skill.name}: อยากเรียน ${r.want} คน สอนได้ ${r.teach} คน`;
        const inner = (
          <>
            <span className="gap__name">{r.skill.name}</span>
            <GapBar n={r.want} max={max} kind="want" />
            <GapBar n={r.teach} max={max} kind="teach" />
          </>
        );
        return (
          <li key={r.skill.id}>
            {onPick ? (
              <button
                className="gap"
                type="button"
                aria-label={label}
                onClick={() => onPick(r.skill.id)}
              >
                {inner}
              </button>
            ) : (
              <Link
                className="gap"
                href={`/members?skill=${r.skill.id}&rel=want`}
                aria-label={label}
              >
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// teacher = ชื่อเล่นของคนสอน (หน้าที่เรียกหาเองจากรายชื่อสมาชิก)
