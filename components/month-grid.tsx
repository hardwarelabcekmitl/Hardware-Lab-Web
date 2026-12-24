import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  byDay,
  monthGrid,
  monthLabel,
  monthOf,
  shiftMonth,
  type CalItem,
} from "@/lib/calendar";
import { WEEKDAY, dateParts, dayKey } from "@/lib/thai-date";

const MON_FIRST = [...WEEKDAY.slice(1), WEEKDAY[0]];

// ตารางปฏิทินหนึ่งเดือนพร้อมปุ่มเปลี่ยนเดือน ใช้ในหน้าแรกและหน้าปฏิทิน
// path = หน้าที่ปุ่มเปลี่ยนเดือนพาไป (ต้องอ่าน ?m=) กดวันที่มีรายการแล้วไปที่รายการของวันนั้นในหน้าปฏิทิน
// บนจอแคบ ช่องของตารางแสดงแค่จุดบอกจำนวน
export function MonthGrid({
  month,
  now,
  items,
  path,
}: {
  month: string;
  now: number;
  items: CalItem[];
  path: "/home" | "/calendar";
}) {
  const grid = monthGrid(month);
  const days = byDay(items);
  const today = dayKey(now);
  const thisMonth = monthOf(now);
  return (
    <>
      <div className="cal-head">
        <Link
          className="ibtn"
          href={`${path}?m=${shiftMonth(month, -1)}`}
          aria-label="เดือนก่อนหน้า"
          scroll={false}
        >
          <Icon name="chevron-left" />
        </Link>
        <h2 id="cal-month" className="cal-head__title">
          {monthLabel(month)}
        </h2>
        <Link
          className="ibtn"
          href={`${path}?m=${shiftMonth(month, 1)}`}
          aria-label="เดือนถัดไป"
          scroll={false}
        >
          <Icon name="chevron-right" />
        </Link>
        {month !== thisMonth ? (
          <Link
            className="btn cal-head__today"
            href={path}
            scroll={false}
          >
            เดือนนี้
          </Link>
        ) : null}
      </div>

      <div className="cal" role="grid" aria-labelledby="cal-month">
        <div className="cal__row cal__row--head" role="row">
          {MON_FIRST.map((w) => (
            <span key={w} className="cal__wd" role="columnheader">
              {w}
            </span>
          ))}
        </div>
        {grid.weeks.map((week) => (
          <div key={week[0].key} className="cal__row" role="row">
            {week.map((d) => {
              const list = days[d.key] ?? [];
              const cls = `cal__day${d.inMonth ? "" : " is-out"}${d.key === today ? " is-today" : ""}`;
              const body = (
                <>
                  <span className="cal__num">{d.day}</span>
                  {list.slice(0, 3).map((it) => (
                    <span
                      key={it.key}
                      className={`cal__chip cal__chip--${it.kind}`}
                    >
                      {it.title}
                    </span>
                  ))}
                  {list.length > 3 ? (
                    <span className="cal__more">อีก {list.length - 3}</span>
                  ) : null}
                  {list.length ? (
                    <span className="cal__dots" aria-hidden="true">
                      {list.slice(0, 4).map((it) => (
                        <i
                          key={it.key}
                          className={`cal__dot cal__chip--${it.kind}`}
                        />
                      ))}
                    </span>
                  ) : null}
                </>
              );
              return list.length && d.inMonth ? (
                <Link
                  key={d.key}
                  className={cls}
                  role="gridcell"
                  href={`/calendar?m=${month}#d-${d.key}`}
                  aria-label={`${dateParts(`${d.key}T12:00:00+07:00`).full} มี ${list.length} รายการ`}
                >
                  {body}
                </Link>
              ) : (
                <span key={d.key} className={cls} role="gridcell">
                  {body}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
