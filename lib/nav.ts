// เมนูหลัก ใช้ทั้งแถบไอคอนด้านซ้าย แถบลอยบนมือถือ และแท็บด้านบน
// wide = ไม่แสดงในแถบลอยบนมือถือ (เข้าจากหน้าแรกแทน)
export type NavItem = {
  id: string;
  href: string;
  icon: string;
  label: string;
  wide?: boolean;
  sep?: boolean;
};

export const NAV: NavItem[] = [
  { id: "home", href: "/home", icon: "home", label: "หน้าแรก" },
  { id: "members", href: "/members", icon: "users", label: "สมาชิก" },
  { id: "basics", href: "/basics", icon: "layers", label: "พื้นฐาน" },
  { id: "years", href: "/years", icon: "sprout", label: "รายปี", wide: true },
  { id: "tracks", href: "/tracks", icon: "branch", label: "สาย" },
  { id: "courses", href: "/courses", icon: "book", label: "วิชา" },
  {
    id: "sessions",
    href: "/sessions",
    icon: "calendar",
    label: "รอบสอน",
    wide: true,
  },
  {
    id: "showcase",
    href: "/showcase",
    icon: "image",
    label: "ผลงาน",
    wide: true,
  },
  {
    id: "admin",
    href: "/admin",
    icon: "sliders",
    label: "จัดการแล็บ",
    wide: true,
    sep: true,
  },
];
