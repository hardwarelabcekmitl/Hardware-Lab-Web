// ชื่อและนามสกุลของสมาชิก (ตาราง person_names ใน 0028) ใช้ได้ทั้งสองฝั่ง
// สมาชิกที่เข้าสู่ระบบเห็นของทุกคน คนนอกเห็นเฉพาะคนที่เปิดแสดงเอง กฎของตารางเป็นตัวกรอง โค้ดไม่ต้องกรองซ้ำ
export type NameRow = {
  person_id: number;
  first_name: string;
  last_name: string | null;
  show_public?: boolean | null;
};

export const NAME_MAX = 60;

export const joinName = (first: string, last?: string | null) =>
  [first, last ?? ""]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ");

export const fullNameOf = (r: NameRow) => joinName(r.first_name, r.last_name);
