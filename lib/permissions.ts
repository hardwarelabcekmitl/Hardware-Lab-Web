// สิทธิ์ที่ให้ผ่าน role (supabase/migrations/0020_roles.sql) ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์
//
// กติกา
// - เช็กสิทธิ์เท่านั้น ห้ามเช็กชื่อ role ในโค้ด เพราะกรรมการตั้งชื่อ role เองได้
// - เพิ่มสิทธิ์ใหม่: เพิ่มใน PERMS ที่นี่ และแก้ constraint roles_perms_known ใน migration ใหม่ให้ตรงกัน
// - ด่านจริงคือกฎของตาราง (has_perm ในฐานข้อมูล) และการเช็กบนสุดของหน้าหรือ action การซ่อนเมนูเป็นแค่ความสะดวก
// - กรรมการได้ "all" คือทุกสิทธิ์
export const PERMS = {
  "tab.manage": "เข้าหน้าจัดการแล็บ",
  "events.manage": "จัดการอีเวนต์และใบสมัคร",
  "posts.manage": "จัดการโพสต์ ผลงาน รางวัล",
  "games.manage": "จัดการคลังบอร์ดเกม",
  "inventory.manage": "จัดการทะเบียนอุปกรณ์และผังห้อง 503",
  "members.manage": "รับและแก้สมาชิก",
  "reviews.all": "ตรวจผลงานทุกสาย",
  "catalog.edit": "แก้รายการทักษะ รายปี และแผนที่",
  "grades.view": "ดูเกรดในภาพรวม",
  export: "ดาวน์โหลด CSV",
} as const;

// คำอธิบายเพิ่มในหน้าต่างแก้ role บอกสิ่งที่ต้องระวัง
export const PERM_NOTE: Partial<Record<keyof typeof PERMS, string>> = {
  "tab.manage": "เห็นไอคอนจัดการแล็บในเมนู งานในหน้านั้นต้องมีสิทธิ์ของงานนั้นด้วย",
  "members.manage":
    "เห็นรหัสนักศึกษาและอีเมลของทุกคน ตั้งหรือแก้กรรมการไม่ได้ ตั้งหัวหน้าสายไม่ได้",
  "grades.view": "เห็นเกรดของสมาชิกทุกคน",
  export:
    "ข้อมูลในไฟล์มีเฉพาะส่วนที่ผู้ดาวน์โหลดมีสิทธิ์อ่าน เช่น รหัสนักศึกษาต้องมีสิทธิ์รับและแก้สมาชิกด้วย",
};

export type Perm = keyof typeof PERMS;

export const ALL = "all";

export const can = (perms: readonly string[] | undefined, perm: Perm) =>
  !!perms && (perms.includes(ALL) || perms.includes(perm));

// ค่าจากฐานข้อมูลตรวจอีกครั้ง เก็บเฉพาะสิทธิ์ที่รู้จัก
export const cleanPerms = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter(
        (p): p is string => p === ALL || (typeof p === "string" && p in PERMS),
      )
    : [];
