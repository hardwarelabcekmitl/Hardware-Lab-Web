import { Fragment } from "react";

// ข้อความไทยที่ขึ้นบรรทัดใหม่ได้เฉพาะตรงช่องว่าง
//
// เบราว์เซอร์ตัดบรรทัดภาษาไทยด้วยพจนานุกรม จึงตัดกลางวลีได้ เช่น "ทุกคน" อยู่ท้ายบรรทัด แล้ว "มีพื้นฐาน" ลงบรรทัดใหม่
// CSS ไม่มีค่าที่ห้ามแบบนี้ (word-break: keep-all ไม่มีผลกับภาษาไทย) ชิ้นนี้จึงห่อแต่ละวลีไว้เป็นก้อน
// วิธีใช้: เขียนข้อความโดยเว้นวรรคตรงที่ยอมให้ขึ้นบรรทัดใหม่ แล้วส่งเป็น <Thai>ข้อความ</Thai>
// วลีที่ยาวกว่าบรรทัดจะยังตัดข้างในได้ตามปกติ จึงไม่ล้นจอ
export function Thai({ children }: { children: string }) {
  const parts = children.split(" ").filter(Boolean);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <span className="ph">{part}</span>
          {i < parts.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
