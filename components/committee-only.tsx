import { CardHead } from "@/components/ui";

// แสดงแทนหน้าของกรรมการ เมื่อคนที่ล็อกอินไม่ได้เป็นกรรมการ
export function CommitteeOnly() {
  return (
    <section className="card stack--full">
      <CardHead title="เฉพาะกรรมการแล็บ" />
      <p className="lede">
        หน้านี้ใช้ได้เฉพาะกรรมการ ถ้าต้องใช้ ติดต่อกรรมการแล็บให้เพิ่มสิทธิ์
      </p>
    </section>
  );
}
