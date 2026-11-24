import { Fragment, type ReactNode } from "react";
import { splitColumns } from "@/lib/columns";

// การ์ดสองคอลัมน์ที่สูงใกล้กัน ใช้แทนการจับคู่การ์ดเป็นแถว เมื่อการ์ดสูงต่างกันมากตามข้อมูล
// (การ์ดที่ยังไม่มีข้อมูลเหลือบรรทัดเดียว ถ้าจับคู่กับการ์ดสูงจะทิ้งช่องว่างไว้ใต้ตัวเอง)
// ลำดับการ์ดไม่เปลี่ยน: ใบแรก ๆ อยู่คอลัมน์ซ้าย ที่เหลืออยู่ขวา บนจอแคบเรียงเป็นคอลัมน์เดียวตามลำดับเดิม
// weight = ความสูงโดยประมาณ 1 = หนึ่งแถว (ราว 44px) ดูวิธีแบ่งที่ lib/columns.ts
export function Columns({
  cards,
}: {
  cards: { key: string; weight: number; node: ReactNode }[];
}) {
  const k = splitColumns(cards.map((c) => c.weight));
  const col = (list: typeof cards) => (
    <div className="stack">
      {list.map((c) => (
        <Fragment key={c.key}>{c.node}</Fragment>
      ))}
    </div>
  );
  return (
    <div className="duo">
      {col(cards.slice(0, k))}
      {col(cards.slice(k))}
    </div>
  );
}
