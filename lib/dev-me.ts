import { EMPTY_PROFILE, type Profile } from "@/lib/profiles";

// ส่วนของโหมดตัวอย่าง (ดู lib/dev-sample.ts) ที่ lib/public-data.ts ต้องใช้ แยกไฟล์ไว้ไม่ให้ import วนกัน
// "ฉัน" ในโหมดตัวอย่าง = HWLAB_DEV_SLUG ถ้าตั้งไว้และมีการ์ดนั้น ไม่งั้นคือคนแรกเมื่อเรียงชื่อเล่น
export function pickDevMe(
  people: { slug: string; nick: string }[],
): string | null {
  const want = process.env.HWLAB_DEV_SLUG;
  if (want && people.some((p) => p.slug === want)) return want;
  return (
    [...people].sort((a, b) => a.nick.localeCompare(b.nick, "th"))[0]?.slug ??
    null
  );
}

export const SAMPLE_PROFILE: Profile = {
  ...EMPTY_PROFILE,
  headline: "ตัวอย่าง: สนใจ Embedded และทำบอร์ดเซนเซอร์",
  about:
    "ข้อความนี้เป็นตัวอย่างของโหมดทดลองในเครื่อง\nใช้ดูว่าหน้าโปรไฟล์หน้าตาเป็นอย่างไรเมื่อมีข้อมูล",
  specialties: ["STM32", "KiCad", "ESP32"],
  links: { github: "https://github.com/example", email: "name@example.com" },
  works: [
    {
      title: "บอร์ดวัดอุณหภูมิ (ตัวอย่าง)",
      detail: "ออกแบบวงจรและเขียน firmware",
      url: "https://example.com",
      year: "2026",
    },
    {
      title: "เกมบนไมโครคอนโทรลเลอร์ (ตัวอย่าง)",
      detail: "",
      url: "",
      year: "2025",
    },
  ],
};
export const SAMPLE_CERTIFIED: { target: string; level: 2 | 3 }[] = [
  { target: "skill:solder", level: 3 },
  { target: "track:embedded:c", level: 2 },
];
