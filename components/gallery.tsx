"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

// รูปของโพสต์หนึ่งโพสต์ในหน้ารายละเอียด
// วางเป็นตารางขนาดไม่เท่ากัน รูปแรกใหญ่สุด กดรูปไหนก็เปิดดูเต็มจอ เลื่อนดูต่อได้ด้วยลูกศร ปุ่มคีย์บอร์ด หรือปัดนิ้ว
// รูปเกิน MAX_TILES จะรวบเป็นช่องสุดท้าย "+จำนวน" กดแล้วเปิดเต็มจอที่รูปถัดไป
const MAX_TILES = 7;

export function Gallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  const tiles = images.slice(0, MAX_TILES);
  const more = images.length - tiles.length;

  return (
    <>
      <ul className={`bento bento--${Math.min(images.length, MAX_TILES)}`}>
        {tiles.map((src, i) => {
          const last = i === tiles.length - 1 && more > 0;
          return (
            <li key={src} className="bento__item">
              <button
                type="button"
                className="bento__btn"
                onClick={() => setOpen(i)}
                aria-label={
                  last
                    ? `ดูรูปทั้งหมด อีก ${more} รูป`
                    : `ดูรูปที่ ${i + 1} จาก ${images.length} แบบเต็มจอ`
                }
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes={
                    i === 0
                      ? "(min-width: 60rem) 50rem, 100vw"
                      : "(min-width: 60rem) 25rem, 50vw"
                  }
                  priority={i === 0}
                  unoptimized={src.startsWith("http")}
                />
                {last ? <span className="bento__more">+{more}</span> : null}
                <span className="bento__zoom" aria-hidden="true">
                  <Icon name="expand" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {images.length > 1 ? (
        <button
          type="button"
          className="btn pub-allphotos"
          onClick={() => setOpen(0)}
        >
          <Icon name="image" />
          ดูรูปทั้งหมด {images.length} รูป
        </button>
      ) : null}
      {open !== null ? (
        <Lightbox
          images={images}
          title={title}
          start={open}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}

// ดูรูปเต็มจอ ใช้ <dialog> จึงกด Esc ปิดได้ และโฟกัสอยู่ในหน้าต่างนี้ระหว่างเปิด
// ใช้กับรูปเดียวได้ด้วย (components/photo-zoom.tsx) สไตล์อยู่ใน app/styles/app.css
export function Lightbox({
  images,
  title,
  start,
  onClose,
}: {
  images: string[];
  title: string;
  start: number;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const [i, setI] = useState(start);
  const n = images.length;
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  // ไม่สั่ง close ตอนถอดออก: โหมดพัฒนาของ React ติดตั้งสองรอบ การ close ในรอบแรกจะยิง onClose แล้วปิดตัวเองทันที
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  // เลื่อนแถบรูปเล็กให้รูปที่เปิดอยู่อยู่ในสายตา
  useEffect(() => {
    strip.current
      ?.querySelector<HTMLElement>(`[data-i="${i}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [i]);

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={`รูปจาก ${title}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="lightbox__top">
        <p className="lightbox__count" aria-live="polite">
          {n > 1 ? `${i + 1} / ${n}` : title}
        </p>
        <button
          type="button"
          className="lightbox__btn"
          onClick={() => dialog.current?.close()}
          aria-label="ปิด"
        >
          <Icon name="x" />
        </button>
      </div>

      {/* กดพื้นที่ว่างรอบรูปเพื่อปิด */}
      <div
        className="lightbox__stage"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {/* รูปขนาดเต็มที่อัปโหลดไว้ (ย่อมาแล้วไม่เกิน 1920 px) ไม่ผ่านตัวย่อของ Vercel */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={images[i]}
          className="lightbox__img"
          src={images[i]}
          alt={n > 1 ? `รูปที่ ${i + 1} จาก ${title}` : title}
        />
        {n > 1 ? (
          <>
            <button
              type="button"
              className="lightbox__btn lightbox__prev"
              onClick={() => go(-1)}
              aria-label="รูปก่อนหน้า"
            >
              <Icon name="chevron-left" />
            </button>
            <button
              type="button"
              className="lightbox__btn lightbox__next"
              onClick={() => go(1)}
              aria-label="รูปถัดไป"
            >
              <Icon name="chevron-right" />
            </button>
          </>
        ) : null}
      </div>

      {n > 1 ? (
        <div className="lightbox__strip" ref={strip}>
          {images.map((src, k) => (
            <button
              key={src}
              type="button"
              data-i={k}
              className={
                k === i ? "lightbox__thumb is-active" : "lightbox__thumb"
              }
              onClick={() => setI(k)}
              aria-label={`รูปที่ ${k + 1}`}
              aria-current={k === i ? "true" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </dialog>
  );
}
