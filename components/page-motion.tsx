"use client";

import { useEffect } from "react";

// ขยับชิ้นส่วนที่มีอยู่แล้วบนหน้าแล็บด้วย GSAP โหลดหลังหน้าแสดงแล้ว
// เครื่องที่ตั้งลดการเคลื่อนไหว หรือโหลดไม่สำเร็จ เห็นหน้าปกติครบทุกส่วน
export function PageMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {};
    let gone = false;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (gone) return;
        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => animate(gsap));
        // สลับแบบแสดงสมาชิกแล้วหน้าสูงขึ้น ตำแหน่งเริ่มของส่วนล่างต้องคิดใหม่
        let wait = 0;
        const ro = new ResizeObserver(() => {
          clearTimeout(wait);
          wait = window.setTimeout(() => ScrollTrigger.refresh(), 200);
        });
        ro.observe(document.body);
        stop = () => {
          clearTimeout(wait);
          ro.disconnect();
          mm.revert();
        };
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop();
    };
  }, []);
  return null;
}

function animate(gsap: (typeof import("gsap"))["gsap"]) {
  // ส่วนที่อยู่บนจอแล้วตอนโหลดเสร็จไม่ต้องซ่อนแล้วโผล่ใหม่
  const below = (sel: string) =>
    gsap.utils
      .toArray<HTMLElement>(sel)
      .filter((el) => el.getBoundingClientRect().top > innerHeight);

  // แผ่นสีสองแผ่นเหลื่อมออกแล้วกลับมาทับตรงกัน เหมือนตั้งแท่นพิมพ์ เริ่มและจบที่ตำแหน่งเดิม
  if (scrollY < innerHeight / 2) {
    gsap
      .timeline()
      .to(".pub-cross__blue", { x: 56, y: -20, duration: 0.45, ease: "power2.out" })
      .to(".pub-cross__red", { x: 28, y: 28, duration: 0.45, ease: "power2.out" }, "<")
      .to(".pub-cross__blue, .pub-cross__red", {
        x: 0,
        y: 0,
        duration: 0.8,
        ease: "power4.inOut",
        clearProps: "transform",
      });
  }

  // ชื่อแล็บเลื่อนออกคนละจังหวะ และรูปซูมช้าๆ ตามการเลื่อนหน้า
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ".pub-hero", start: "top top", end: "bottom top", scrub: 0.4 },
    })
    .to(".pub-hero h1 > span", { xPercent: (i: number) => [14, 5, 9][i] ?? 0 }, 0)
    .to(".pub-cross__photo img", { scale: 1.15 }, 0);

  // รูปเครื่องมือและรูปผลงาน: แผ่นสีปาดก่อน แล้วรูปปาดทับ
  below(".about, .bill__row").forEach((row) => {
    gsap
      .timeline({
        defaults: { duration: 0.7, ease: "power3.inOut" },
        scrollTrigger: { trigger: row, start: "top 75%", once: true },
      })
      .from(row.querySelector(".bill__text, .about__list"), { x: row.matches(".about") ? 48 : -48 }, 0)
      .fromTo(
        row.querySelector(".shot"),
        { clipPath: "inset(0% 100% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" },
        0,
      )
      .fromTo(
        row.querySelectorAll(".shot img"),
        { clipPath: "inset(0% 100% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" },
        0.3,
      );
  });

  // รางวัลและสมาชิกยกขึ้นเรียงกัน ล้าง transform ทิ้งเพื่อไม่ชนกับรูปที่ขยายเมื่อชี้
  for (const [list, items] of [
    [".fame-list", ".fame-list > li"],
    [".people-row", ".people-row > li:nth-child(-n + 6)"],
  ]) {
    if (!below(list).length) continue;
    gsap.from(items, {
      y: 96,
      duration: 0.7,
      ease: "power3.out",
      stagger: 0.09,
      clearProps: "transform",
      scrollTrigger: { trigger: list, start: "top 85%", once: true },
    });
  }

  // หัวข้อติดต่อเลื่อนเข้าที่ตามการเลื่อนหน้า
  gsap.from("#contact-h", {
    xPercent: 18,
    ease: "none",
    scrollTrigger: { trigger: ".pub-contact", start: "top bottom", end: "top 35%", scrub: 0.4 },
  });
}
