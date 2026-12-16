import { CardHead } from "@/components/ui";

// แสดงแทนหน้าของกรรมการ เมื่อคนที่ล็อกอินไม่ได้เป็นกรรมการ
// title และ text เปลี่ยนได้ สำหรับหน้าที่เข้าได้ด้วยสิทธิ์จาก role (lib/permissions.ts)
export function CommitteeOnly({
  title = "เฉพาะกรรมการแล็บ",
  text = "หน้านี้ใช้ได้เฉพาะกรรมการ ถ้าต้องใช้ ติดต่อกรรมการแล็บให้เพิ่มสิทธิ์",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="card stack--full">
      <CardHead title={title} />
      <p className="lede">{text}</p>
    </section>
  );
}

// หน้าที่เข้าได้ด้วยสิทธิ์จาก role แสดงชื่อสิทธิ์ที่ต้องมี
export function NeedPerm({ label }: { label: string }) {
  return (
    <CommitteeOnly
      title="ไม่มีสิทธิ์เข้าหน้านี้"
      text={`หน้านี้ใช้ได้เฉพาะกรรมการ และสมาชิกที่มีสิทธิ์ ${label} ถ้าต้องใช้ ติดต่อกรรมการแล็บ`}
    />
  );
}
