import type { Profile } from "@/lib/profiles";
// เนื้อหาของหน้าสาธารณะ ( / , /activities/[slug] , /profile/[slug] ) ทั้งหมดอยู่ไฟล์นี้ แก้ที่นี่ที่เดียว
// เมื่อต่อ Supabase แล้ว ไฟล์นี้คือสิ่งที่จะถูกแทนด้วยการอ่านฐานข้อมูล รูปร่างข้อมูลจึงตั้งให้ตรงกับตารางที่จะมี
//
// หน้านี้เป็นหน้าของแล็บสำหรับคนนอก (บริษัท หน่วยงาน อาจารย์ นักศึกษา) ไม่ใช่หน้าอธิบายระบบสมาชิก
//
// วิธีเขียนข้อความ: เว้นวรรคตรงที่ยอมให้ขึ้นบรรทัดใหม่ หน้าเว็บจะไม่ตัดบรรทัดกลางวลี (ดู components/thai.tsx)
// วิธีใส่รูป: วางไฟล์ใน public/landing/ แล้วใส่ทางเป็น "/landing/ชื่อไฟล์.jpg"
//
// ห้ามใส่ผลงาน รางวัล ชื่อหน่วยงาน หรือตัวเลขที่แต่งขึ้น
// ชื่อและโลโก้ของบริษัทหรือหน่วยงานต้องได้รับอนุญาตก่อนขึ้นหน้าสาธารณะ

// true = แสดงกรอบตัวอย่างและหมายเหตุของส่วนที่ยังไม่มีข้อมูล (ไว้ดูโครงตอนพัฒนา)
// false = ซ่อนส่วนที่ยังว่าง หน้าเว็บแสดงเฉพาะของจริง (ค่าที่ใช้เวลาเอาไปโชว์คนอื่น)
export const SHOW_SAMPLE_FRAMES = false;

// ชนิดของโพสต์: activity กิจกรรม, work ผลงาน, award รางวัล (ขึ้น Hall of Fame)
export type PostKind = "activity" | "work" | "award";
export const KIND_LABEL: Record<PostKind, string> = {
  activity: "กิจกรรม",
  work: "ผลงาน",
  award: "รางวัล",
};
export type Work = {
  slug: string; // ใช้เป็นทางของหน้ารายละเอียด /activities/<slug>
  kind?: PostKind; // ไม่ใส่ = กิจกรรม
  title: string;
  tag: string;
  event?: string; // รางวัล: ชื่อรายการแข่งขัน
  client?: string; // ทำให้ใครหรือร่วมกับใคร
  date?: string;
  detail?: string; // คำอธิบายในหน้ารายละเอียด
  image?: string; // รูปปก
  gallery?: string[]; // รูปเพิ่มในหน้ารายละเอียด
};
export type Year = 1 | 2 | 3 | 4 | "grad"; // grad = ป.โท
export type Lab = "hardware" | "smc"; // smc = Smart City Research Center KMITL (ชื่อเดิม SML)
export type Person = {
  id: string; // people.id เป็นข้อความ คีย์ที่ไม่เปลี่ยน ใช้ในลิงก์ /members/<id> (ข้อมูลสำรองในไฟล์นี้ใช้ slug แทน)
  slug: string; // ชื่อโปรไฟล์ (people.profilename) ใช้เป็นทางของหน้าโปรไฟล์ /profile/<slug> สมาชิกเปลี่ยนเองได้
  legacySlug?: string; // slug เดิมก่อนเปลี่ยนเป็นชื่อโปรไฟล์ ลิงก์เก่า /profile/<slug เดิม> ส่งต่อมาที่ชื่อปัจจุบัน
  nick: string;
  fullName?: string; // ชื่อและนามสกุล มีเฉพาะคนที่เปิดแสดงในหน้าสาธารณะเอง (person_names ใน 0028)
  year: Year;
  labs: Lab[];
  image?: string; // ไม่มีรูปจะแสดงตัวอักษรแรกของชื่อเล่นแทน
  profile?: Profile; // โปรไฟล์ที่เจ้าของเขียนเอง (ตาราง profiles) ไม่มีถ้ายังไม่เคยแก้
  certified?: { target: string; level: 2 | 3 }[]; // ทักษะที่กรรมการรับรอง เฉพาะคนที่ไม่ได้ปิดการแสดง (certified_skills ใน 0012)
};
export type Service = { title: string; detail: string; icon?: string };
export type Partner = { name: string; logo?: string };
export type Award = {
  slug?: string;
  title: string;
  event: string;
  detail: string;
  image?: string;
};
export type Stat = { value: string; label: string };
export type ContactLink = { label: string; href: string; icon: string };

// ข้อความส่วนบนสุด จุดขายที่ Pentor บอก (23 พ.ย. 2569): สมาชิกถนัดฮาร์ดแวร์ ทุกคนมีพื้นฐาน ถามแล้วตอบได้
// lede เขียนใหม่ 25 ธ.ค. 2569 จากจุดประสงค์ของแล็บที่ Ichi บอก แทนคำชุดที่ Pentor รับเมื่อ 19 ธ.ค. 2569 รอ Pentor ดู
// เว้นวรรคเฉพาะตรงที่ยอมให้ขึ้นบรรทัดใหม่ (components/thai.tsx)
export const HERO = {
  titleAccent: "Hardware Laboratory",
  title: "วิศวะคอม สจล.",
  lede: "พื้นที่เรียนรู้และทำโครงงานฮาร์ดแวร์ ของนักศึกษา พร้อมเครื่องมือและอุปกรณ์ให้ใช้",
  // รูปจากโฟลเดอร์ Hardware Training 2026 ที่ Pentor ส่งมา (IMG_2847, IMG_2790)
  // 19 ธ.ค. 2569: ลองเปลี่ยนเป็นรูปรวมสมาชิกหลังประชุมแล็บ และลองวางรูปนั้นใต้หัวข้อสมาชิก Pentor เลือกรูปนี้เป็นรูปหลักต่อ และไม่เพิ่มรูปในหน้าแรกเพราะจะรก
  image: "/landing/hero-training-room.jpg" as string | undefined, // สัดส่วน 16:9
};

// เกี่ยวกับห้องแล็บ สามข้อตามจุดประสงค์ของห้องปฏิบัติการที่ Ichi บอก (25 ธ.ค. 2569) รอ Pentor ดู
export const ABOUT = {
  title: "เกี่ยวกับห้องแล็บ",
  // ชื่อเต็มและชื่อที่คนใช้ค้น Google อ่านจากข้อความบนหน้า จึงต้องอยู่ในประโยคที่มองเห็น
  lede: "ห้องปฏิบัติการ และวิจัยฮาร์ดแวร์ หรือ Hardware\u00a0Lab เป็นห้องแล็บของ ภาควิชาวิศวกรรมคอมพิวเตอร์ (CE) สจล.",
  image: "/landing/hero-bench.jpg",
  items: [
    {
      title: "เรียนรู้และดูแลอุปกรณ์",
      detail:
        "สมาชิกได้เรียนรู้และฝึกใช้เครื่องมือ ในห้องปฏิบัติการ และร่วมกันดูแลอุปกรณ์ ให้พร้อมใช้งาน",
    },
    {
      title: "ทำโครงงานฮาร์ดแวร์",
      detail: "แล็บมีอุปกรณ์ให้นักศึกษา ใช้ทำโครงงานเกี่ยวกับฮาร์ดแวร์",
    },
    {
      title: "ทำงานต่อจากคาบปฏิบัติ",
      detail:
        "งานในคาบที่ทำไม่เสร็จทันเวลา นำมาทำต่อที่แล็บได้ เช่น วิชา Circuits and Electronics, Digital Systems และ Microcontroller",
    },
  ],
};

// ตัวเลขใต้ส่วนบนสุด จะแสดงเมื่อมีตัวเลขจริงครบ 3 ช่องขึ้นไป ช่องที่ยังไม่มีให้ใส่ "—"
// 74 นับจากชีตสมาชิกเมื่อ 23 พ.ย. 2569 ให้ Pentor ยืนยันก่อนเปิดจริง
export const STATS: Stat[] = [
  { value: "74", label: "สมาชิกปี 2569" },
  { value: "—", label: "ผลงานที่ทำแล้ว" },
  { value: "—", label: "หน่วยงานที่เคยร่วมงาน" },
];

// บริษัทและหน่วยงานที่เคยร่วมงาน โลโก้แสดงบนแผ่นขาว ใช้ไฟล์พื้นใสหรือพื้นขาว ไม่มีโลโก้ก็ใส่แค่ชื่อได้
// ตัวอย่าง: { name: "ชื่อหน่วยงาน", logo: "/landing/partner-01.png" }
export const PARTNERS: Partner[] = [];

// ผลงานและกิจกรรมของแล็บ แต่ละรายการมีหน้ารายละเอียดของตัวเอง
// มีไม่เกิน 3 รายการจะแสดงเป็นการ์ดแนวนอนเรียงเต็มแถว (รูป 16:10) มี 4 รายการขึ้นไปจะเป็นแถวการ์ดแนวตั้งเลื่อนได้ (รูป 3:4)
// ตอนนี้มีแค่กิจกรรมสองงานตามที่ Pentor ให้มา (23 พ.ย. 2569) ผลงานเทคนิคและการแข่งขันจะตามมาช่วงเปิดเทอม
export const WORKS: Work[] = [
  {
    slug: "hardware-training-2026",
    title: "Hardware Training 2026",
    tag: "กิจกรรม 2026",
    image: "/landing/work-hardware-training-2026.jpg",
  },
  {
    slug: "cego-5",
    title: "CE:GO 5",
    tag: "กิจกรรม 2026",
    date: "19 ถึง 21 พ.ย. 2026",
    image: "/landing/work-cego-5.jpg",
  },
];

// งานที่แล็บรับทำ ช่อง icon เลือกจากชื่อใน components/icons.tsx (ไม่ใส่จะใช้รูปชิป)
// ตัวอย่าง: { title: "ออกแบบแผงวงจร", detail: "อธิบายหนึ่งถึงสองบรรทัดว่าทำอะไรให้ได้", icon: "chip" }
export const SERVICES: Service[] = [];

// Hall of Fame รางวัลและการแข่งขัน รูปสี่เหลี่ยมจัตุรัส
// ตัวอย่าง: { title: "รางวัลชนะเลิศ", event: "ชื่อรายการ 2568", detail: "ชื่อทีมและชื่อผลงาน", image: "/landing/fame-01.jpg" }
export const AWARDS: Award[] = [];

// สมาชิก รูปจากโฟลเดอร์ "Hardware Board Photo 2026" ที่ Pentor ส่งมา (23 พ.ย. 2569)
// 28 คนแรกใช้รูปที่แล็บคัดไว้ในโฟลเดอร์ "เอารูปนี้" อีก 45 คนสุ่มรูปจากโฟลเดอร์ของแต่ละคนตามที่ Pentor สั่ง เปลี่ยนรูปได้
// ในนั้น 7 คนที่รูปสุ่มไม่เห็นหน้า (ไอซ์ ปี 4, ไอซ์ ปี 2, หมอ, เลนนี่, พร้อม, แคท, เต ปี 3) Claude เลือกรูปหน้าตรงมาแทนแล้ว
// ชั้นปีอ่านจากชื่อโฟลเดอร์ 1D ถึง 4D ส่วน 6D+ คือ ป.โท (ตรงกับคำตอบ "ป โท" ในฟอร์มสมาชิกของแล็บ)
// รูปต้นฉบับอยู่ที่ ~/Downloads/HW-Lab-Photos-2026/members/ ชื่อเล่นสะกดตามชื่อโฟลเดอร์
// แล็บของแต่ละคนมาจากฟอร์มสมาชิก (ช่อง "แลป") คนที่อยู่ SMC อย่างเดียวหรือทั้งสองแล็บจะมีป้ายบนการ์ด
// 6 คนที่อยู่ในฟอร์มแต่ยังไม่มีรูป ใส่เป็นการ์ดไม่มีรูปไว้ก่อน (photo: false) แสตมป์ ปี 2 ใช้ slug เดิม y2-tam
// แต่ละคนมีหน้าโปรไฟล์สาธารณะที่ /profile/<slug> ซึ่งต่อไปจะดึงข้อมูลที่เจ้าตัวตั้งไว้จากฐานข้อมูล
export const YEARS: Year[] = [4, 3, 2, 1, "grad"];
export const yearLabel = (y: Year) => (y === "grad" ? "ป.โท" : `ปี ${y}`);
// ป้ายแล็บบนการ์ด คนที่อยู่ Hardware อย่างเดียวไม่ต้องมีป้าย
export const labTag = (labs: Lab[]) =>
  !labs.includes("smc") ? null : labs.includes("hardware") ? "HW, SMC" : "SMC";
export const LAB_NAME: Record<Lab, string> = {
  hardware: "Hardware Laboratory",
  smc: "SMC",
};
const p = (
  year: Year,
  slug: string,
  nick: string,
  opt: { labs?: Lab[]; photo?: boolean } = {},
): Person => {
  const id = `${year === "grad" ? "grad" : `y${year}`}-${slug}`;
  return {
    id,
    slug: id,
    nick,
    year,
    labs: opt.labs ?? ["hardware"],
    image: opt.photo === false ? undefined : `/landing/people/${id}.jpg`,
  };
};
export const PEOPLE: Person[] = [
  p(4, "iq", "IQ"),
  p(4, "ice", "ไอซ์"),
  p(4, "in", "อิ๊น"),
  p(4, "alice", "อลิส"),
  p(4, "tim", "ทิม"),
  p(4, "te", "เต"),
  p(3, "pentor", "เป็นต่อ", { labs: ["hardware", "smc"] }),
  p(3, "ice", "ไอซ์"),
  p(3, "am", "แอม"),
  p(3, "earth", "เอิร์ท"),
  p(3, "ishi", "อิชิ"),
  p(3, "mook", "มุก"),
  p(3, "punch", "พั้นช์"),
  p(3, "best", "เบสท์", { labs: ["smc"] }),
  p(3, "tin", "ติน"),
  p(3, "diew", "เดียว"),
  p(3, "guide", "ไกด์"),
  p(3, "heng", "เฮง"),
  p(3, "idea", "ไอเดีย", { labs: ["hardware", "smc"] }),
  p(3, "te", "เต"),
  p(3, "tata", "ตาต้า"),
  p(3, "cat", "แคท", { labs: ["hardware", "smc"] }),
  p(3, "ken", "เคน", { labs: ["hardware", "smc"] }),
  p(3, "gatjang", "กัตจัง"),
  p(3, "fame", "เฟม", { photo: false }),
  p(3, "dear", "เดียร์", { photo: false }),
  p(3, "phrom", "พร้อม", { photo: false }),
  p(3, "sky", "สกาย", { photo: false }),
  p(3, "nene", "เนเน่", { photo: false }),
  p(2, "valen", "วาเลน"),
  p(2, "yam", "แยม"),
  p(2, "nice", "ไนซ์"),
  p(2, "tam", "แสตมป์"),
  p(2, "zack", "แซ๊ก", { labs: ["hardware", "smc"] }),
  p(2, "kao", "เก้า"),
  p(2, "ice", "ไอซ์"),
  p(2, "mor", "หมอ", { labs: ["hardware", "smc"] }),
  p(2, "lenny", "เลนนี่"),
  p(2, "phuenkler", "เพื่อนเกลอ"),
  p(2, "prompt", "พร้อมท์"),
  p(2, "poon", "ปุ๊น"),
  p(2, "por", "ป๋อ", { labs: ["smc"] }),
  p(2, "pluem", "ปลื้ม", { labs: ["smc"] }),
  p(2, "bank", "แบงค์"),
  p(2, "boss", "บอส"),
  p(2, "thee", "ธีร์"),
  p(2, "toy", "ทอย"),
  p(2, "zen", "เซน"),
  p(2, "see", "ซี"),
  p(2, "chim", "ชิม"),
  p(2, "khaokla", "ข้าวกล้า"),
  p(2, "kafew", "กาฟิว"),
  p(1, "x", "เอ็กซ์"),
  p(1, "arm", "อาร์ม"),
  p(1, "an-an", "อันอัน"),
  p(1, "yuki", "ยูกิ"),
  p(1, "ping", "ปิง"),
  p(1, "guide", "ไกด์"),
  p(1, "captain", "กัปตัน"),
  p(1, "kan", "กันต์"),
  p(1, "it", "อิฐ"),
  p(1, "ing", "อิง", { labs: ["smc"] }),
  p(1, "xiaoping", "เสี่ยวผิง"),
  p(1, "riri", "ริรรี่"),
  p(1, "mint", "มิ้นท์"),
  p(1, "mon", "ม่อน"),
  p(1, "phum", "ภูมิ", { labs: ["smc"] }),
  p(1, "phak", "ภาค"),
  p(1, "phrom", "พร้อม"),
  p(1, "pluem", "ปลื้ม"),
  p(1, "nannam", "น่านน้ำ"),
  p(1, "title", "ไตเติ้ล", { photo: false }),
  p("grad", "oat", "โอ๊ต", { labs: ["hardware", "smc"] }),
  p("grad", "song", "สอง", { labs: ["hardware", "smc"] }),
  p("grad", "view", "วิว", { labs: ["smc"] }),
  p("grad", "bambi", "แบมบี้", { labs: ["smc"] }),
  p("grad", "naning", "นะนิ้ง", { labs: ["smc"] }),
  p("grad", "tee", "ตี้", { labs: ["hardware", "smc"] }),
  p("grad", "cartoon", "การ์ตูน", { labs: ["smc"] }),
];

// ลำดับการ์ดคนในแต่ละชั้นปี ตอนนี้เรียงชื่อเล่นตามตัวอักษร (ก ถึง ฮ ก่อน สระหน้าไม่นับ แล้วตามด้วยชื่ออังกฤษ)
// Pentor จะเปลี่ยนเป็นเรียงตาม skill set จากระบบหลังบ้านภายหลัง แก้ที่ฟังก์ชันนี้ที่เดียว
export const sortPeople = (list: Person[]) =>
  [...list].sort((a, b) => a.nick.localeCompare(b.nick, "th"));

// ข้อความใต้หัวข้อสมาชิก จุดขายของแล็บตามที่ Pentor บอก คำชุดนี้ Pentor รับเมื่อ 19 ธ.ค. 2569 (ไม่ใส่จำนวนสมาชิก)
export const PEOPLE_LEDE =
  "สมาชิกทุกคนมีพื้นฐานฮาร์ดแวร์เหมือนกัน สายที่สนใจต่างกันไป";

// ช่องทางติดต่อแล็บ icon เลือกจากชื่อใน components/icons.tsx
export const CONTACT = {
  // ที่ตั้งของแล็บ Pentor ให้ไว้ 25 พ.ย. 2569
  address:
    "ห้อง ECC-504 ชั้น 5 อาคารปฏิบัติการรวมวิศวกรรมศาสตร์ 2 (ECC) สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง",
  links: [
    {
      label: "hw_lab_kmitl",
      href: "https://www.instagram.com/hw_lab_kmitl/",
      icon: "instagram",
    },
    {
      label: "hardwarelab.ce.kmitl@gmail.com",
      href: "mailto:hardwarelab.ce.kmitl@gmail.com",
      icon: "mail",
    },
  ] as ContactLink[],
};

// ลิงก์บนแถบบนของหน้าสาธารณะ แสดงเฉพาะส่วนที่มีข้อมูล (หรือทุกส่วนเมื่อเปิดกรอบตัวอย่าง)
// จำนวนผลงาน รางวัล และสมาชิกมาจากฐานข้อมูล ส่งมาจาก components/pub-shell.tsx
const has = (n: number) => n > 0 || SHOW_SAMPLE_FRAMES;
export const pubNav = (n: { works: number; awards: number; people: number }) =>
  [
    { href: "/#about", label: "เกี่ยวกับห้องแล็บ" },
    has(PARTNERS.length) ? { href: "/#partners", label: "เคยร่วมงานกับ" } : null,
    has(n.works) ? { href: "/#work", label: "ผลงาน" } : null,
    has(SERVICES.length) ? { href: "/#services", label: "งานที่รับ" } : null,
    has(n.awards) ? { href: "/#fame", label: "Hall of Fame" } : null,
    has(n.people) ? { href: "/#people", label: "สมาชิก" } : null,
    { href: "/events", label: "อีเวนต์" },
    { href: "/#contact", label: "ติดต่อ" },
  ].filter((l): l is { href: string; label: string } => l !== null);
