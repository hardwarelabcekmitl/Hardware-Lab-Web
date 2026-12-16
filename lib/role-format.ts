// ชนิดข้อมูลของ role ที่สองฝั่งใช้ร่วมกัน ตัวอ่านอยู่ที่ lib/roles.ts (0020_roles.sql)
export type RoleMember = {
  id: string; // people.id เป็นข้อความ เหมือน Member.id ใน roster
  grantedBy: string | null;
  grantedAt: string;
};
export type Role = {
  key: string;
  name: string;
  description: string;
  perms: string[];
  builtin: boolean; // role พื้นฐาน (0023): committee และ member ลบไม่ได้
  members: RoleMember[]; // role member ว่างเสมอ เพราะสมาชิกทุกคนอยู่อัตโนมัติ
};

// role พื้นฐาน key คงที่ ตรงกับ 0023_builtin_roles.sql
export const COMMITTEE_ROLE = "committee";
export const MEMBER_ROLE = "member";

export const ROLE_LIMIT = { name: 60, description: 300 };
export const ROLE_KEY_RE = /^[a-z][a-z0-9-]{1,40}$/;
// key ไม่แสดงในหน้าจอ สร้างให้เองตอนสร้าง role ชื่อ role เปลี่ยนได้โดยไม่กระทบสมาชิกใน role
export const newRoleKey = () =>
  `r-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
