import type { Metadata } from "next";
import { can, PERMS } from "@/lib/permissions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NeedPerm } from "@/components/committee-only";
import { AnswerFile } from "@/components/answer-file";
import { Icon } from "@/components/icons";
import { CardHead } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { EDITED_COLUMN, EMAIL_COLUMN, TIME_COLUMN, answerText } from "@/lib/open-event-format";
import { getAdminEvent, getResponses } from "@/lib/open-events";
import { sampleOn } from "@/lib/sample-mode";
import { dateParts, hhmm } from "@/lib/thai-date";

export const metadata: Metadata = { title: "ใบสมัคร" };

// ใบสมัครของอีเวนต์หนึ่งรายการเป็นตาราง (คอลัมน์เดียวกับไฟล์ Excel) ใหม่สุดก่อน และปุ่มดาวน์โหลดไฟล์ Excel
// ตารางกว้างกว่าจอได้ จึงเลื่อนซ้ายขวาในกรอบของตาราง ทั้งหน้าไม่เลื่อนแนวนอน
// ไฟล์แนบเปิดผ่าน /manage/events/file ซึ่งสร้างลิงก์ชั่วคราวให้เฉพาะกรรมการ
export default async function ResponsesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const member = await getMember();
  if (!member || !can(member.perms, "events.manage")) return <NeedPerm label={PERMS["events.manage"]} />;
  const { id } = await params;
  const event = await getAdminEvent(id);
  if (!event) notFound();
  const [responses, sample] = await Promise.all([getResponses(id), sampleOn()]);
  const list = [...responses].reverse();
  const withEmail = event.kmitlOnly || responses.some((r) => r.email);
  const withEdited = event.allowEdit || responses.some((r) => r.updatedAt);

  return (
    <div className="stack stack--full">
      <section className="card">
        <CardHead page title={`ใบสมัคร ${event.title}`}>
          <span className="count">{responses.length}</span>
        </CardHead>
        <div className="row-actions">
          <Link className="btn" href={`/manage/events/${id}`}>
            กลับไปแก้อีเวนต์
          </Link>
          {responses.length && !sample ? (
            <a className="btn btn--primary" href={`/manage/events/${id}/export`} download>
              <Icon name="download" />
              ดาวน์โหลด Excel
            </a>
          ) : null}
        </div>
        <p className="hint">
          ไฟล์ Excel มีข้อมูลส่วนตัวของผู้สมัคร เก็บและส่งต่อเท่าที่จำเป็น
          ลิงก์ไฟล์แนบในไฟล์ Excel เปิดได้เฉพาะกรรมการที่เข้าสู่ระบบ
        </p>
      </section>

      <section className="card">
        {list.length ? (
          <div
            className="rtable-wrap"
            role="region"
            aria-label="ตารางใบสมัคร เลื่อนซ้ายขวาได้"
            tabIndex={0}
          >
            <table className="rtable">
              <thead>
                <tr>
                  <th scope="col">ใบที่</th>
                  <th scope="col">{TIME_COLUMN}</th>
                  {withEdited ? <th scope="col">{EDITED_COLUMN}</th> : null}
                  {withEmail ? <th scope="col">{EMAIL_COLUMN}</th> : null}
                  {event.fields.map((f) => (
                    <th key={f.id} scope="col">
                      {f.column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((r, i) => {
                  const d = dateParts(r.createdAt);
                  return (
                    <tr key={r.id}>
                      <td className="rtable__num">{responses.length - i}</td>
                      <td className="rtable__time">
                        {d.short} {d.year} {hhmm(r.createdAt)}
                      </td>
                      {withEdited ? (
                        <td className="rtable__time">
                          {r.updatedAt ? (
                            `${dateParts(r.updatedAt).short} ${dateParts(r.updatedAt).year} ${hhmm(r.updatedAt)}`
                          ) : (
                            <span className="dash">-</span>
                          )}
                        </td>
                      ) : null}
                      {withEmail ? (
                        <td className="rtable__time">
                          {r.email ?? <span className="dash">-</span>}
                        </td>
                      ) : null}
                      {event.fields.map((f) => {
                        const a = r.answers[f.id];
                        return (
                          <td
                            key={f.id}
                            className={f.type === "long" ? "rtable__long" : undefined}
                          >
                            {a === undefined || a === "" ? (
                              <span className="dash">-</span>
                            ) : typeof a === "string" ? (
                              a
                            ) : (
                              <AnswerFile
                                path={a.path}
                                name={answerText(a)}
                                image={f.type === "image"}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="hint">
            ยังไม่มีใบสมัคร{event.isPublic ? "" : " อีเวนต์นี้ยังเป็นร่าง เลือก แสดงบนหน้าเว็บ ในหน้าแก้อีเวนต์เพื่อเปิดให้สมัคร"}
          </p>
        )}
      </section>
    </div>
  );
}
