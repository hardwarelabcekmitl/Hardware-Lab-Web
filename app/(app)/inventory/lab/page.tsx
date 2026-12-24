import type { Metadata } from "next";
import { getMember, isCommittee } from "@/lib/auth";
import { dbMessage } from "@/lib/db-error";
import { getLabLayouts } from "@/lib/lab";
import { sampleOn } from "@/lib/sample-mode";
import { LabClient } from "./lab-client";

export const metadata: Metadata = { title: "ผังห้องปฏิบัติการ 3 มิติ" };

// ห้องปฏิบัติการแบบ 3 มิติ กรรมการและบัญชีของแล็บจัดผังได้หลายแบบและเลือกว่าแบบไหนคือผังปัจจุบัน
// สมาชิกคนอื่นดูได้เฉพาะผังปัจจุบัน ผังอื่นไม่ถูกส่งมาที่เบราว์เซอร์
export default async function LabPage() {
  const [member, sample] = await Promise.all([getMember(), sampleOn()]);
  const canEdit = isCommittee(member);
  const { layouts, error } = await getLabLayouts(canEdit);
  return (
    <div className="stack stack--full">
      <h1 className="visually-hidden">ผังห้องปฏิบัติการ 3 มิติ</h1>
      {error && canEdit ? (
        <p className="form__error" role="alert">
          {dbMessage("โหลดผังไม่สำเร็จ", error, "0033_lab_layouts.sql")}
        </p>
      ) : null}
      {error || (!layouts.length && !canEdit) ? (
        <section className="card">
          <div className="empty">
            <h2>ยังไม่มีผังห้องปฏิบัติการ</h2>
            <p>ผังจะแสดงที่นี่เมื่อกรรมการเลือกผังปัจจุบันแล้ว</p>
          </div>
        </section>
      ) : (
        <LabClient layouts={layouts} canEdit={canEdit} canSave={!sample} />
      )}
    </div>
  );
}
