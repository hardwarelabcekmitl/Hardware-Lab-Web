import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CardHead, Stub } from "@/components/ui";
import { ALL_TRACKS, BASICS } from "@/lib/derive";
import { getEvidence } from "@/lib/evidence";
import { getRoster } from "@/lib/roster";

export const metadata: Metadata = { title: "จัดการแล็บ" };

// หน้าของกรรมการแล็บ โพสต์และการตรวจผลงานใช้ได้แล้ว การ์ดที่เหลือยังเป็นโครง รอตารางบทบาทกับสิทธิ์จาก Pentor
const BLOCKS = [
  {
    title: "สมาชิกและบทบาท",
    text: "รับสมาชิกใหม่ ตั้งบทบาท และนำสมาชิกออกจากรายชื่อ",
    wait: "รอตารางบทบาทกับสิทธิ์ ว่าใครเห็นและแก้อะไรได้",
  },
  {
    title: "รายการทักษะและสาย",
    text: `ตอนนี้มีพื้นฐาน ${BASICS.length} ข้อ และ ${ALL_TRACKS.length} สาย แก้รายการได้จากที่นี่`,
    wait: "รอรายการพื้นฐานจริง และทักษะรายสายที่ยังดึงไม่ครบ",
  },
  {
    title: "นำเข้าจากแบบสอบถาม",
    text: "ดึงคำตอบจาก Google Form มาเป็นระดับทักษะเริ่มต้นของสมาชิก",
    wait: "รอแบบสอบถามและรูปแบบไฟล์คำตอบ",
  },
];

export default async function AdminPage() {
  const [{ members }, { items: waiting }] = await Promise.all([
    getRoster(),
    getEvidence({ status: "pending" }),
  ]);
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>จัดการแล็บ</h1>
            <p className="lede">สำหรับกรรมการแล็บ</p>
          </div>
        </div>
        <span className="chip">
          <Icon name="users" className="icon--sm" />
          สมาชิก {members.length} คน
        </span>
      </section>

      <section className="card">
        <CardHead title="โพสต์">
          <Link className="btn btn--primary" href="/admin/posts">
            จัดการโพสต์
          </Link>
        </CardHead>
        <p>
          เพิ่มกิจกรรม ผลงาน และรางวัลพร้อมรูป โพสต์ชนิดรางวัลขึ้นใน Hall of Fame ของหน้าแรก
        </p>
      </section>

      <section className="card">
        <CardHead title="ตรวจผลงาน">
          <span className="count">{waiting.length}</span>
          <Link className="btn" href="/admin/reviews">
            ไปตรวจ
          </Link>
        </CardHead>
        <p>
          {waiting.length
            ? `มีผลงาน ${waiting.length} ชิ้นรอตรวจ ผ่านแล้วระดับทักษะของเจ้าของขยับให้เอง`
            : "ยังไม่มีผลงานรอตรวจ สมาชิกส่งผลงานได้จากแผนที่ทักษะของแต่ละสาย และจากหน้าพื้นฐาน"}
        </p>
      </section>

      <div className="duo">
        {BLOCKS.map((b) => (
          <section key={b.title} className="card">
            <CardHead title={b.title} />
            <p>{b.text}</p>
            <Stub>{b.wait}</Stub>
          </section>
        ))}
      </div>
    </div>
  );
}
