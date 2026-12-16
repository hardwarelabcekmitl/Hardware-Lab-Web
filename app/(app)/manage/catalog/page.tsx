import type { Metadata } from "next";
import { NeedPerm } from "@/components/committee-only";
import { can, PERMS } from "@/lib/permissions";
import { getMember } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog-server";
import { ALL_TRACKS } from "@/lib/derive";
import { CatalogClient } from "./catalog-client";

export const metadata: Metadata = { title: "ทักษะ รายปี และแผนที่" };

type Props = { searchParams: Promise<{ tab?: string; track?: string }> };

// แก้รายการที่ทั้งเว็บใช้: ทักษะ แนวทางรายปี และแผนที่ของแต่ละสาย
// กรรมการแก้ได้ทั้งหมด หัวหน้าสายเข้าได้เฉพาะแผนที่ของสายที่ดูแล
// /manage/catalog?tab=maps&track=embedded เปิดแผนที่ของสายนั้น
export default async function CatalogPage({ searchParams }: Props) {
  const [member, catalog, sp] = await Promise.all([
    getMember(),
    getCatalog(),
    searchParams,
  ]);
  // committee ในไฟล์นี้หมายถึงแก้ได้ทุกส่วน: กรรมการ หรือผู้ที่มีสิทธิ์ catalog.edit (0022)
  const committee = can(member?.perms, "catalog.edit");
  const tracks = ALL_TRACKS.filter(
    (t) => committee || member?.leadTracks.includes(t.id),
  );
  if (!member || !tracks.length) return <NeedPerm label={PERMS["catalog.edit"]} />;
  const tab =
    committee && (sp.tab === "years" || sp.tab === "skills")
      ? sp.tab
      : committee && sp.tab !== "maps"
        ? "skills"
        : "maps";
  const track = tracks.find((t) => t.id === sp.track)?.id ?? tracks[0].id;
  return (
    <CatalogClient
      catalog={catalog}
      committee={committee}
      tab={tab}
      track={track}
      tracks={tracks.map((t) => ({ id: t.id, name: t.name, group: t.group }))}
    />
  );
}
