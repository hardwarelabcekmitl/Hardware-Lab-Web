import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { CardHead, Stub } from "@/components/ui";

export const metadata: Metadata = { title: "ผลงาน" };

export default function ShowcasePage() {
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>ผลงาน</h1>
            <p className="lede">งานที่สมาชิกแล็บทำ ทั้งโปรเจกต์ในวิชาและงานแข่ง</p>
          </div>
        </div>
        <button className="btn btn--primary" type="button" disabled>
          <Icon name="image" />
          เพิ่มผลงาน
        </button>
      </section>

      <section className="card">
        <CardHead title="ผลงานทั้งหมด">
          <span className="count">0</span>
        </CardHead>
        <div className="empty">
          <h3>ยังไม่มีผลงาน</h3>
          <p>ผลงานหนึ่งชิ้นจะมีชื่อ รูป คนทำ ทักษะที่ใช้ และปีที่ทำ</p>
        </div>
        <Stub>
          หน้านี้เป็นโครง ยังไม่มีข้อมูลผลงานและฟอร์มเพิ่มผลงาน ถ้าจะเปิดให้คนนอกดู
          ต้องขอความยินยอมจากเจ้าของผลงานก่อน
        </Stub>
      </section>
    </div>
  );
}
