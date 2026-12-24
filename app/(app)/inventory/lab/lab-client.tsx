"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
import type { LabLayout } from "@/lib/lab-format";
import {
  createLayout,
  deleteLayout,
  patchLayout,
  pullLayouts,
  renameLayout,
  setCurrentLayout,
} from "./actions";
import { mountLab } from "./engine";

const api = {
  pull: pullLayouts,
  create: createLayout,
  patch: patchLayout,
  rename: renameLayout,
  drop: deleteLayout,
  use: setCurrentLayout,
};

// โครงปุ่มและแผงของผัง 3 มิติ engine.js หาแต่ละชิ้นจาก data-l แล้วคุมต่อเอง
export function LabClient({
  layouts,
  canEdit,
  canSave,
}: {
  layouts: LabLayout[];
  canEdit: boolean;
  canSave: boolean; // false = โหมดตัวอย่าง แก้เล่นได้แต่ไม่บันทึก
}) {
  const root = useRef<HTMLDivElement>(null);
  const start = useRef({ layouts, canEdit, canSave });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const stop = new AbortController();
    let clean = () => {};
    mountLab(el, { ...start.current, api, signal: stop.signal })
      .then((fn) => (stop.signal.aborted ? fn() : (clean = fn)))
      .catch(() => {
        const msg = el.querySelector('[data-l="loadmsg"]');
        if (msg)
          msg.textContent = "โหลดโมเดลไม่สำเร็จ ตรวจการเชื่อมต่อแล้วเปิดหน้านี้ใหม่";
      });
    return () => {
      stop.abort();
      clean();
    };
  }, []);

  const name = (
    <span>
      <b data-l="pname">ผังห้องปฏิบัติการ</b>
      <small data-l="pstate">กำลังโหลด</small>
    </span>
  );
  return (
    <div className="lab" ref={root}>
      <div className="lab__load" data-l="load">
        <span data-l="loadmsg" role="status">
          กำลังโหลดโมเดล
        </span>
      </div>
      <div data-l="gaps" aria-hidden="true" />
      <div className="lab__mar" data-l="mar" hidden />
      <div className="lab__stick" data-l="stick" hidden aria-hidden="true">
        <i />
      </div>

      <div className="lab__top">
        {canEdit ? (
          <button
            type="button"
            className="lab__pick lab__box"
            data-l="pick"
            aria-haspopup="dialog"
          >
            <Icon name="layers" />
            {name}
          </button>
        ) : (
          <div className="lab__pick lab__box">{name}</div>
        )}
        <div className="lab__hist lab__box">
          <button
            type="button"
            data-l="undo"
            aria-label="เลิกทำ"
            title="เลิกทำ (Ctrl+Z)"
            disabled
            hidden={!canEdit}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            data-l="redo"
            aria-label="ทำซ้ำคำสั่ง"
            title="ทำอีกครั้ง (Ctrl+Y)"
            disabled
            hidden={!canEdit}
          >
            <Icon name="redo" />
          </button>
          <button type="button" data-l="helpb" aria-label="วิธีใช้" title="วิธีใช้">
            <Icon name="help" />
          </button>
        </div>
      </div>

      <div className="lab__dock">
        <div className="lab__side">
          <section
            className="lab__cmp lab__box"
            data-l="cmp"
            hidden
            aria-label="เทียบผัง"
          />
          <section
            className="lab__sel lab__box"
            data-l="sel"
            hidden
            aria-label="ของที่เลือก"
          >
            <header>
              <div>
                <b data-l="sname" />
                <small data-l="sinfo" />
              </div>
              <button type="button" data-l="sizeb" aria-expanded="false">
                ขนาด
              </button>
              <button
                type="button"
                className="lab__x"
                data-l="sclose"
                aria-label="เลิกเลือก"
              >
                <Icon name="x" />
              </button>
            </header>
            <form className="lab__size" data-l="size" hidden>
              <label>
                กว้าง (ซม.)
                <input
                  className="lab__in"
                  data-l="sw"
                  type="number"
                  inputMode="numeric"
                  min={20}
                  max={400}
                />
              </label>
              <label>
                ลึก (ซม.)
                <input
                  className="lab__in"
                  data-l="sd"
                  type="number"
                  inputMode="numeric"
                  min={20}
                  max={400}
                />
              </label>
              <button type="submit">ใช้ขนาดนี้</button>
            </form>
            <div className="lab__acts">
              <button type="button" data-l="r90">
                <Icon name="rotate" />
                หมุน 90°
              </button>
              <button type="button" data-l="rm">
                <Icon name="turn-left" />
                ซ้าย 15°
              </button>
              <button type="button" data-l="rp">
                <Icon name="turn-right" />
                ขวา 15°
              </button>
              <button type="button" data-l="dup">
                <Icon name="copy" />
                ทำซ้ำ
              </button>
              <button type="button" className="lab__del" data-l="del">
                <Icon name="trash" />
                ลบ
              </button>
            </div>
          </section>
        </div>
        <div className="lab__tip lab__box" data-l="walktip" hidden />
        <div className="lab__tools" data-l="tools" hidden>
          <button type="button" data-l="addb" aria-haspopup="dialog">
            <Icon name="plus" />
            เพิ่มของ
          </button>
          <button type="button" data-l="multi" aria-pressed="false">
            <Icon name="marquee" />
            เลือกหลายชิ้น
          </button>
          <button type="button" className="lab__pri" data-l="saveb" hidden>
            บันทึกผัง
          </button>
        </div>
        <div className="lab__modes lab__box" role="group" aria-label="มุมมอง">
          <button type="button" data-m="orbit" aria-pressed="true">
            3 มิติ
          </button>
          <button type="button" data-m="top" aria-pressed="false">
            มองจากบน
          </button>
          <button type="button" data-m="walk" aria-pressed="false">
            เดินในห้อง
          </button>
        </div>
      </div>
      <div
        className="lab__toast"
        data-l="toast"
        role="status"
        aria-live="polite"
        hidden
      />
      <dialog
        className="lab__dialog"
        data-l="dialog"
        aria-labelledby="lab-sheet"
      >
        <div className="lab__sheet" data-l="sheet" />
      </dialog>
    </div>
  );
}
