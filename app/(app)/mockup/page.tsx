import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { MOCKUP_HOURS, MOCKUP_VIEW_LABEL, mockupView } from "@/lib/sample-mode";
import { skipAuth } from "@/lib/supabase/env";
import { MockupSwitch } from "./mockup-client";

export const metadata: Metadata = { title: "Mockup" };

// หน้าที่ควรเปิดดูตอนสาธิต เรียงตามลำดับที่เล่าเรื่องได้ต่อกัน committee = เห็นเฉพาะมุมกรรมการ
const TOUR: {
  href: string;
  icon: string;
  title: string;
  sub: string;
  committee?: boolean;
}[] = [
  {
    href: "/home",
    icon: "home",
    title: "หน้าแรก",
    sub: "รายการของฉัน ประกาศ รอบสอนและกิจกรรมที่กำลังจะมา พื้นฐานที่ยังขาด",
  },
  {
    href: "/members",
    icon: "users",
    title: "สมาชิก",
    sub: "ระดับทักษะของสมาชิกแต่ละคน กรองตามชั้นปี สาย และทักษะ",
  },
  {
    href: "/tracks/embedded",
    icon: "branch",
    title: "แผนที่ทักษะของสาย Embedded",
    sub: "ลำดับหัวข้อที่ควรเรียน หัวข้อที่รับรองแล้ว และการส่งผลงานให้ตรวจ",
  },
  {
    href: "/sessions",
    icon: "calendar",
    title: "รอบสอน",
    sub: "รอบที่เปิดรับ การลงชื่อ และการเช็กชื่อหลังจบรอบ",
  },
  {
    href: "/calendar",
    icon: "calendar",
    title: "ปฏิทิน",
    sub: "กิจกรรม รอบสอน และกำหนดส่งของงานในเดือนเดียวกัน",
  },
  {
    href: "/projects",
    icon: "layers",
    title: "งานของแล็บ",
    sub: "กระดานงานสามสถานะ ทีม และห้องคุยของแต่ละงาน",
  },
  {
    href: "/inventory",
    icon: "chip",
    title: "อุปกรณ์ห้อง 503",
    sub: "ทะเบียนอุปกรณ์ ผังห้อง 3 มิติ การขอยืม และรายการยืมคืน",
  },
  {
    href: "/dashboard",
    icon: "chart",
    title: "ภาพรวม",
    sub: "กราฟระดับทักษะของทั้งแล็บ แยกตามชั้นปีและตามสัปดาห์",
  },
  {
    href: "/manage/reviews",
    icon: "check",
    title: "ตรวจผลงาน",
    sub: "ผลงานที่สมาชิกส่ง รอกรรมการหรือหัวหน้าสายให้ผ่านหรือขอแก้",
    committee: true,
  },
  {
    href: "/manage/members",
    icon: "sliders",
    title: "จัดการสมาชิก",
    sub: "รับสมาชิกใหม่ แต่งตั้งกรรมการและหัวหน้าสาย",
    committee: true,
  },
  {
    href: "/manage/catalog",
    icon: "pencil",
    title: "แก้รายการทักษะ รายปี และแผนที่",
    sub: "รายการที่กรรมการปรับได้เองจากหน้าเว็บ",
    committee: true,
  },
];

export default async function MockupPage() {
  const view = await mockupView();
  const on = view !== null || skipAuth;
  const asCommittee = view === "committee" || (skipAuth && view === null);
  const tour = TOUR.filter((t) => !t.committee || asCommittee);
  return (
    <div className="stack stack--full">
      <section className="card hero">
        <div className="hero__id">
          <div>
            <h1>Mockup</h1>
            <p className="lede">
              ดูเว็บในสภาพที่มีข้อมูลครบทุกหน้า โดยใช้ข้อมูลสมมติ ข้อมูลจริงของแล็บไม่ถูกแก้ไข
            </p>
          </div>
        </div>
      </section>

      <div className="duo">
        <section className="card" aria-labelledby="mock-switch">
          <CardHead
            title={
              on
                ? `กำลังเปิด Mockup${view ? ` มุม${MOCKUP_VIEW_LABEL[view]}` : ""}`
                : "เปิด Mockup"
            }
            id="mock-switch"
          />
          <MockupSwitch current={view} fixed={skipAuth} />
        </section>

        <section className="card" aria-labelledby="mock-what">
          <CardHead title="สิ่งที่ควรทราบ" id="mock-what" />
          <ul className="mock__notes">
            <li>
              ชื่อเล่นและรูปเป็นของสมาชิกจริง ส่วนระดับทักษะ รอบสอน ผลงานที่ส่งตรวจ เกรด งาน
              ปฏิทิน และข้อความในห้องคุยเป็นข้อมูลสมมติ
              ไม่ได้สะท้อนความสามารถจริงของสมาชิกคนใด
            </li>
            <li>
              ระหว่างเปิด Mockup บันทึกหรือแก้ไขข้อมูลไม่ได้ ทุกปุ่มบันทึกจะแจ้งให้ออกจาก Mockup
              ก่อน
            </li>
            <li>
              Mockup มีผลเฉพาะเบราว์เซอร์นี้ สมาชิกคนอื่นยังเห็นข้อมูลจริงตามปกติ
              และปิดเองเมื่อครบ {MOCKUP_HOURS} ชั่วโมงหรือเมื่อออกจากระบบ
            </li>
          </ul>
        </section>
      </div>

      <section className="card" aria-labelledby="mock-tour">
        <CardHead title="หน้าที่ควรเปิดดู" id="mock-tour" />
        {on ? null : (
          <p className="hint">เปิด Mockup ก่อน หน้าด้านล่างจึงจะมีข้อมูลสมมติให้ดู</p>
        )}
        <ul className="rows">
          {tour.map((t) => (
            <li key={t.href}>
              <Link className="rowlink" href={t.href}>
                <Icon name={t.icon} className="icon--sm" />
                <span className="rowlink__text">
                  <span>{t.title}</span>
                  <span className="rowlink__sub">{t.sub}</span>
                </span>
                <Icon name="arrow" className="icon--sm rowlink__go" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
