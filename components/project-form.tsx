"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  createProject,
  deleteProject,
  updateProject,
  type ProjectInput,
} from "@/app/(app)/projects/actions";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import {
  PROJECT_KIND,
  PROJECT_LIMITS as L,
  PROJECT_STATUS,
  type Project,
  type ProjectKind,
  type ProjectStatus,
} from "@/lib/project-format";

// หน้าต่างเสนองานใหม่ หรือแก้งานที่มีอยู่ (project มีค่า)
// งานใหม่: คนที่เสนอเป็นหัวหน้างาน แก้งาน: หัวหน้างานกับกรรมการเปลี่ยนหัวหน้างานและลบงานได้
export const EMPTY_PROJECT: ProjectInput = {
  title: "",
  kind: "internal",
  status: "idea",
  summary: "",
  detail: "",
  partner: "",
  due: "",
  links: [],
};

export function ProjectForm({
  project,
  onClose,
}: {
  project?: Project;
  onClose: () => void;
}) {
  const router = useRouter();
  const { members } = useRoster();
  const dlg = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState<ProjectInput>(
    project
      ? {
          title: project.title,
          kind: project.kind,
          status: project.status,
          summary: project.summary,
          detail: project.detail,
          partner: project.partner,
          due: project.due ?? "",
          links: project.links,
        }
      : EMPTY_PROJECT,
  );
  const [lead, setLead] = useState(project?.lead ?? "");
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const el = dlg.current;
    if (!el || el.open) return;
    el.showModal();
    el.querySelector<HTMLElement>("input, select, textarea")?.focus();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await (
      project
        ? updateProject(project.id, f, lead !== project.lead ? lead : undefined)
        : createProject(f)
    ).catch(() => ({ error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง", id: undefined }));
    setSaving(false);
    if (res.error) return setError(res.error);
    onClose();
    if (!project && res.id) router.push(`/projects/${res.id}`);
    else router.refresh();
  };
  const remove = async () => {
    if (!project) return;
    setSaving(true);
    const res = await deleteProject(project.id).catch(() => ({
      error: "ลบไม่สำเร็จ",
    }));
    setSaving(false);
    if (res.error) return setError(res.error);
    onClose();
    router.push("/projects");
  };

  return (
    <dialog
      className="dialog dialog--wide"
      ref={dlg}
      aria-labelledby="pf-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog__head">
          <h2 id="pf-title">{project ? "แก้ไขงาน" : "เสนองาน"}</h2>
          <button
            className="ibtn ibtn--plain"
            type="button"
            aria-label="ปิดโดยไม่บันทึก"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="dialog__body form pf">
          <label className="form__row">
            <span className="form__label">ชื่องาน</span>
            <input
              className="input"
              required
              minLength={3}
              maxLength={L.title}
              value={f.title}
              placeholder="เช่น บอร์ดวัดอุณหภูมิให้ห้องแล็บเคมี"
              onChange={(e) => set("title", e.target.value)}
            />
          </label>
          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ชนิด</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.kind}
                  onChange={(e) => set("kind", e.target.value)}
                >
                  {(Object.keys(PROJECT_KIND) as ProjectKind[]).map((k) => (
                    <option key={k} value={k}>
                      {PROJECT_KIND[k]}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
            </label>
            <label className="form__row">
              <span className="form__label">สถานะ</span>
              <span className="pick">
                <select
                  className="select"
                  value={f.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {PROJECT_STATUS[k]}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </span>
            </label>
          </div>
          <label className="form__row">
            <span className="form__label">สรุปสั้น ๆ</span>
            <textarea
              className="textarea"
              rows={2}
              maxLength={L.summary}
              value={f.summary}
              placeholder="งานนี้ทำอะไร ให้หน่วยงานใด"
              onChange={(e) => set("summary", e.target.value)}
            />
          </label>
          <div className="form__two">
            <label className="form__row">
              <span className="form__label">ผู้ว่าจ้างหรือผู้จัด</span>
              <input
                className="input"
                maxLength={L.partner}
                value={f.partner}
                placeholder="ไม่บังคับ"
                onChange={(e) => set("partner", e.target.value)}
              />
            </label>
            <label className="form__row">
              <span className="form__label">กำหนดส่ง</span>
              <input
                className="input"
                type="date"
                value={f.due}
                onChange={(e) => set("due", e.target.value)}
              />
              <span className="field__help">ใส่แล้วจะแสดงในปฏิทินแล็บ</span>
            </label>
          </div>
          <label className="form__row">
            <span className="form__label">รายละเอียด</span>
            <textarea
              className="textarea"
              rows={5}
              maxLength={L.detail}
              value={f.detail}
              placeholder="ขอบเขตงาน สิ่งที่ต้องส่งมอบ อุปกรณ์ที่ใช้ สมาชิกที่ต้องการในทีม"
              onChange={(e) => set("detail", e.target.value)}
            />
          </label>

          <div className="form__row">
            <span className="form__label">ลิงก์ของงาน</span>
            <span className="field__help">
              ไฟล์ออกแบบ repo เอกสาร หรือประกาศของงานแข่ง
            </span>
            {f.links.map((l, i) => (
              <div key={i} className="pf__link">
                <input
                  className="input pf__link-label"
                  maxLength={60}
                  value={l.label}
                  placeholder="ชื่อลิงก์"
                  aria-label={`ชื่อของลิงก์ที่ ${i + 1}`}
                  onChange={(e) =>
                    set(
                      "links",
                      f.links.map((x, k) =>
                        k === i ? { ...x, label: e.target.value } : x,
                      ),
                    )
                  }
                />
                <input
                  className="input"
                  type="url"
                  inputMode="url"
                  value={l.url}
                  placeholder="https://"
                  aria-label={`ที่อยู่ของลิงก์ที่ ${i + 1}`}
                  onChange={(e) =>
                    set(
                      "links",
                      f.links.map((x, k) =>
                        k === i ? { ...x, url: e.target.value } : x,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  className="ibtn ibtn--plain"
                  aria-label={`ลบลิงก์ที่ ${i + 1}`}
                  onClick={() =>
                    set(
                      "links",
                      f.links.filter((_, k) => k !== i),
                    )
                  }
                >
                  <Icon name="x" />
                </button>
              </div>
            ))}
            {f.links.length < L.links ? (
              <button
                type="button"
                className="btn"
                onClick={() =>
                  set("links", [...f.links, { label: "", url: "" }])
                }
              >
                <Icon name="plus" />
                เพิ่มลิงก์
              </button>
            ) : null}
          </div>

          {project ? (
            <>
              <label className="form__row">
                <span className="form__label">หัวหน้างาน</span>
                <span className="pick">
                  <select
                    className="select"
                    value={lead}
                    onChange={(e) => setLead(e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nick} ({m.year})
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </span>
                <span className="field__help">
                  เปลี่ยนแล้ว คนใหม่เป็นคนแก้งานและจัดทีมแทน
                </span>
              </label>
              <div className="danger">
                {asking ? (
                  <>
                    <p>
                      <strong>ลบงานนี้?</strong> รายชื่อทีมและห้องคุยของงานจะถูกลบด้วย
                      กู้คืนไม่ได้ ถ้าเพียงหยุดทำชั่วคราว ให้เปลี่ยนสถานะเป็นพักไว้แทน
                    </p>
                    <div className="danger__act">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setAsking(false)}
                        disabled={saving}
                      >
                        ไม่ลบ
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger"
                        disabled={saving}
                        onClick={remove}
                      >
                        ลบงาน
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn--danger-quiet"
                    onClick={() => setAsking(true)}
                  >
                    ลบงาน
                  </button>
                )}
              </div>
            </>
          ) : null}
        </div>
        {error ? (
          <p className="form__error dialog__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog__foot">
          <button className="btn" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={saving}
            data-state={saving ? "loading" : undefined}
          >
            {project ? "บันทึก" : "เสนองาน"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
