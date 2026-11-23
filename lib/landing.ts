// เนื้อหาของหน้าสาธารณะ ( / , /activities/[slug] , /people/[slug] ) ทั้งหมดอยู่ไฟล์นี้ แก้ที่นี่ที่เดียว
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

export type Work = {
  slug: string; // ใช้เป็นทางของหน้ารายละเอียด /activities/<slug>
  title: string;
  tag: string;
  client?: string; // ทำให้ใครหรือร่วมกับใคร
  date?: string;
  detail?: string; // คำอธิบายในหน้ารายละเอียด
  image?: string; // รูปปก
  gallery?: string[]; // รูปเพิ่มในหน้ารายละเอียด
};
export type Year = 1 | 2 | 3 | 4 | "alumni";
export type Person = {
  slug: string; // ใช้เป็นทางของหน้าโปรไฟล์ /people/<slug>
  nick: string;
  year: Year;
  image: string;
};
export type Service = { title: string; detail: string; icon?: string };
export type Partner = { name: string; logo?: string };
export type Award = { title: string; event: string; detail: string; image?: string };
export type Stat = { value: string; label: string };
export type ContactLink = { label: string; href: string; icon: string };

// ข้อความส่วนบนสุด เขียนจากจุดขายที่ Pentor บอก (23 พ.ย. 2569): สมาชิกถนัดฮาร์ดแวร์ ทุกคนมีพื้นฐาน ถามแล้วตอบได้
export const HERO = {
  titleAccent: "Hardware Laboratory",
  title: "วิศวะคอม สจล.",
  lede: "สมาชิกของเราถนัดฮาร์ดแวร์ ทุกคนมีพื้นฐาน ถามอะไรก็ตอบได้",
  // รูปจากโฟลเดอร์ Hardware Training 2026 ที่ Pentor ส่งมา (IMG_2847, IMG_2790) Claude เลือกให้ก่อน เปลี่ยนได้
  image: "/landing/hero-training-room.jpg" as string | undefined, // สัดส่วน 16:9
  sideImage: "/landing/hero-bench.jpg" as string | undefined, // สัดส่วน 3:4 แสดงเฉพาะจอกว้าง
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
  { slug: "hardware-training-2026", title: "Hardware Training 2026", tag: "กิจกรรม 2026", image: "/landing/work-hardware-training-2026.jpg" },
  { slug: "cego-5", title: "CE:GO 5", tag: "กิจกรรม 2026", date: "19 ถึง 21 พ.ย. 2026", image: "/landing/work-cego-5.jpg" },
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
// ชั้นปีอ่านจากชื่อโฟลเดอร์ 1D ถึง 4D ส่วน 6D+ ใส่เป็นศิษย์เก่า (รอ Pentor ยืนยัน)
// รูปต้นฉบับอยู่ที่ ~/Downloads/HW-Lab-Photos-2026/members/ ชื่อเล่นสะกดตามชื่อโฟลเดอร์
// แต่ละคนมีหน้าโปรไฟล์สาธารณะที่ /people/<slug> ซึ่งต่อไปจะดึงข้อมูลที่เจ้าตัวตั้งไว้จากฐานข้อมูล
export const YEARS: Year[] = [4, 3, 2, 1, "alumni"];
export const yearLabel = (y: Year) => (y === "alumni" ? "ศิษย์เก่า" : `ปี ${y}`);
const p = (year: Year, slug: string, nick: string): Person => {
  const id = `${year === "alumni" ? "alumni" : `y${year}`}-${slug}`;
  return { slug: id, nick, year, image: `/landing/people/${id}.jpg` };
};
export const PEOPLE: Person[] = [
  p(4, "iq", "IQ"),
  p(4, "ice", "ไอซ์"),
  p(4, "in", "อิ๊น"),
  p(4, "alice", "อลิส"),
  p(4, "tim", "ทิม"),
  p(4, "te", "เต"),
  p(3, "pentor", "เป็นต่อ"),
  p(3, "ice", "ไอซ์"),
  p(3, "am", "แอม"),
  p(3, "earth", "เอิร์ท"),
  p(3, "ishi", "อิชิ"),
  p(3, "mook", "มุก"),
  p(3, "punch", "พั้นช์"),
  p(3, "best", "เบสท์"),
  p(3, "tin", "ติน"),
  p(3, "diew", "เดียว"),
  p(3, "guide", "ไกด์"),
  p(3, "heng", "เฮง"),
  p(3, "idea", "ไอเดีย"),
  p(3, "te", "เต"),
  p(3, "tata", "ตาต้า"),
  p(3, "cat", "แคท"),
  p(3, "ken", "เคน"),
  p(3, "gatjang", "กัตจัง"),
  p(2, "valen", "วาเลน"),
  p(2, "yam", "แยม"),
  p(2, "nice", "ไนซ์"),
  p(2, "tam", "แตม"),
  p(2, "zack", "แซ๊ก"),
  p(2, "kao", "เก้า"),
  p(2, "ice", "ไอซ์"),
  p(2, "mor", "หมอ"),
  p(2, "lenny", "เลนนี่"),
  p(2, "phuenkler", "เพื่อนเกลอ"),
  p(2, "prompt", "พร้อมท์"),
  p(2, "poon", "ปุ๊น"),
  p(2, "por", "ป๋อ"),
  p(2, "pluem", "ปลื้ม"),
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
  p(1, "ing", "อิง"),
  p(1, "xiaoping", "เสี่ยวผิง"),
  p(1, "riri", "ริรรี่"),
  p(1, "mint", "มิ้นท์"),
  p(1, "mon", "ม่อน"),
  p(1, "phum", "ภูมิ"),
  p(1, "phak", "ภาค"),
  p(1, "phrom", "พร้อม"),
  p(1, "pluem", "ปลื้ม"),
  p(1, "nannam", "น่านน้ำ"),
  p("alumni", "oat", "โอ๊ต"),
  p("alumni", "song", "สอง"),
  p("alumni", "view", "วิว"),
  p("alumni", "bambi", "แบมบี้"),
  p("alumni", "naning", "นะนิ้ง"),
  p("alumni", "tee", "ตี้"),
  p("alumni", "cartoon", "การ์ตูน"),
];

// ลำดับการ์ดคนในแต่ละชั้นปี ตอนนี้เรียงชื่อเล่นตามตัวอักษร (ก ถึง ฮ ก่อน สระหน้าไม่นับ แล้วตามด้วยชื่ออังกฤษ)
// Pentor จะเปลี่ยนเป็นเรียงตาม skill set จากระบบหลังบ้านภายหลัง แก้ที่ฟังก์ชันนี้ที่เดียว
export const sortPeople = (list: Person[]) => [...list].sort((a, b) => a.nick.localeCompare(b.nick, "th"));

// ข้อความใต้หัวข้อสมาชิก จุดขายของแล็บตามที่ Pentor บอก
export const PEOPLE_LEDE = "ไม่จำเป็นต้องเชี่ยวชาญทุกเรื่อง ส่วนด้านอื่น แต่ละคนก็มีสายที่ตัวเองสนใจ";

// ช่องทางติดต่อแล็บ icon เลือกจากชื่อใน components/icons.tsx
export const CONTACT = {
  lede: "มีเรื่องฮาร์ดแวร์อยากถาม หรืออยากชวนทำงาน ทักมาได้",
  links: [
    { label: "hw_lab_kmitl", href: "https://www.instagram.com/hw_lab_kmitl/", icon: "instagram" },
    { label: "hardwarelab.ce.kmitl@gmail.com", href: "mailto:hardwarelab.ce.kmitl@gmail.com", icon: "mail" },
  ] as ContactLink[],
};

// ลิงก์บนแถบบนของหน้าสาธารณะ แสดงเฉพาะส่วนที่มีข้อมูล (หรือทุกส่วนเมื่อเปิดกรอบตัวอย่าง)
const has = (n: number) => n > 0 || SHOW_SAMPLE_FRAMES;
export const PUB_NAV = [
  has(PARTNERS.length) ? { href: "/#partners", label: "เคยร่วมงานกับ" } : null,
  has(WORKS.length) ? { href: "/#work", label: "ผลงาน" } : null,
  has(SERVICES.length) ? { href: "/#services", label: "งานที่รับ" } : null,
  has(AWARDS.length) ? { href: "/#fame", label: "Hall of Fame" } : null,
  has(PEOPLE.length) ? { href: "/#people", label: "สมาชิก" } : null,
  { href: "/#contact", label: "ติดต่อ" },
].filter((l): l is { href: string; label: string } => l !== null);
