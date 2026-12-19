"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { useRoster } from "@/components/roster";
import { uploadImage } from "@/lib/upload";

// แนบรูปไม่กี่รูปกับฟอร์ม (เช่น สภาพของอุปกรณ์ตอนยืมและตอนคืน) รูปถูกย่อในเครื่องแล้วเก็บในโฟลเดอร์ของคนที่อัปโหลด
// folder = โฟลเดอร์ย่อยใต้ people/<id>/ กฎของ Storage ให้อัปโหลดได้เฉพาะโฟลเดอร์ของตัวเอง
export function PhotoPicker({
  photos,
  onChange,
  max,
  folder,
  label = "แนบรูป",
  onError,
}: {
  photos: string[];
  onChange: (next: string[]) => void;
  max: number;
  folder: string;
  label?: string;
  onError: (message: string) => void;
}) {
  const { meId } = useRoster();
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files?.length || !meId) return;
    onError("");
    setBusy(true);
    try {
      const added: string[] = [];
      for (const f of [...files].slice(0, max - photos.length))
        added.push(await uploadImage(f, `people/${meId}/${folder}`, 1600));
      onChange([...photos, ...added]);
    } catch (err) {
      onError(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ev__photos">
      {photos.map((p, i) => (
        <span key={p} className="ev__photo">
          <Image src={p} alt="" width={72} height={72} unoptimized />
          <button
            type="button"
            className="ev__photo-x"
            aria-label={`นำรูปที่ ${i + 1} ออก`}
            onClick={() => onChange(photos.filter((x) => x !== p))}
          >
            <Icon name="x" className="icon--sm" />
          </button>
        </span>
      ))}
      {photos.length < max ? (
        <label
          className="btn ev__add"
          data-state={busy ? "loading" : undefined}
        >
          <Icon name="image" />
          {busy ? "กำลังอัปโหลด" : label}
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      ) : null}
    </div>
  );
}
