// เมนูหลักของหน้าหลังล็อกอิน: 6 หมวดในแถบไอคอน หมวดที่มีหลายหน้าแสดงแถบหน้าย่อยเหนือเนื้อหา (components/shell.tsx)
// เดิมทุกหน้าเป็นไอคอนของตัวเอง พอมี 12 หน้า แถบไอคอนยาวเกินและจำไม่ได้ว่าไอคอนไหนคืออะไร จึงจัดเป็นหมวด (25 พ.ย. 2569)
// wide = ไม่แสดงในแถบลอยบนมือถือ (เข้าจากหน้าแรกหรือค้นหาแทน) committee = แสดงเฉพาะกรรมการ
export type NavPage = {
  id: string;
  href: string;
  label: string;
  also?: string[];
};
export type NavItem = {
  id: string;
  href: string;
  icon: string;
  label: string;
  pages?: NavPage[];
  wide?: boolean;
  sep?: boolean;
  committee?: boolean;
};

export const NAV: NavItem[] = [
  { id: "home", href: "/home", icon: "home", label: "หน้าแรก" },
  { id: "members", href: "/members", icon: "users", label: "สมาชิก" },
  {
    id: "skills",
    href: "/basics",
    icon: "layers",
    label: "ทักษะ",
    pages: [
      // หน้าของแต่ละทักษะ (/skills/<รหัส>) อยู่ในหมวดนี้
      { id: "basics", href: "/basics", label: "พื้นฐาน", also: ["/skills"] },
      { id: "tracks", href: "/tracks", label: "สาย" },
      { id: "years", href: "/years", label: "รายปี" },
      // หน้าเกรดของฉันเป็นส่วนหนึ่งของหมวดวิชา
      { id: "courses", href: "/courses", label: "วิชา", also: ["/grades"] },
      { id: "guides", href: "/guides", label: "คู่มือ" },
    ],
  },
  {
    id: "activity",
    href: "/sessions",
    icon: "calendar",
    label: "กิจกรรม",
    pages: [
      { id: "sessions", href: "/sessions", label: "รอบสอน" },
      { id: "calendar", href: "/calendar", label: "ปฏิทิน" },
      { id: "projects", href: "/projects", label: "งาน" },
      { id: "showcase", href: "/showcase", label: "ผลงาน" },
    ],
  },
  { id: "dashboard", href: "/dashboard", icon: "chart", label: "ภาพรวม" },
  {
    id: "admin",
    href: "/admin",
    icon: "sliders",
    label: "จัดการแล็บ",
    wide: true,
    sep: true,
    committee: true,
  },
  // ดูเว็บด้วยข้อมูลสมมติ ใช้สาธิตให้กรรมการดู (lib/sample-mode.ts) สมาชิกทุกคนเปิดได้
  { id: "mockup", href: "/mockup", icon: "eye", label: "Mockup", wide: true },
];

const under = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

// หน้าที่เปิดอยู่อยู่หมวดไหน และเป็นหน้าย่อยไหน
export function locate(pathname: string): { item: NavItem; page?: NavPage } {
  for (const item of NAV) {
    const page = item.pages?.find(
      (p) => under(pathname, p.href) || p.also?.some((a) => under(pathname, a)),
    );
    if (page) return { item, page };
    if (!item.pages && under(pathname, item.href)) return { item };
  }
  return { item: NAV[0] };
}

// ทุกหน้าที่ไปได้ เรียงตามเมนู ใช้ในหน้าแรกและช่องค้นหา
export const allPages = (committee: boolean) =>
  NAV.filter((n) => !n.committee || committee).flatMap((n) =>
    n.pages
      ? n.pages.map((p) => ({
          id: p.id,
          href: p.href,
          label: p.label,
          icon: n.icon,
          group: n.label,
        }))
      : [{ id: n.id, href: n.href, label: n.label, icon: n.icon, group: "" }],
  );
