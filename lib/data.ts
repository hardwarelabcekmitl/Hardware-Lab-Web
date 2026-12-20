// รายการทักษะ สาย และชนิดข้อมูลของหน้าหลังล็อกอิน
// ค่าในไฟล์นี้ที่ขึ้นต้นด้วย DEFAULT_ คือ "ค่าตั้งต้น" กรรมการแก้ทับได้จากหน้าเว็บ (/manage/catalog เก็บในตาราง lab_config)
// หน้าเว็บจึงต้องอ่านผ่าน catalog เสมอ: ฝั่งเซิร์ฟเวอร์ใช้ getCatalog() ใน lib/catalog-server.ts ฝั่งเบราว์เซอร์ใช้ useCatalog() ใน components/catalog.tsx
// ห้าม import DEFAULT_SKILLS ไปแสดงผลตรง ๆ
// รายการทักษะ (DEFAULT_SKILLS) เป็นร่างแรกที่ Claude เขียนตามที่ Pentor สั่ง (24 พ.ย. 2569) รอกรรมการแล็บปรับ สมาชิกจริงอ่านจากฐานข้อมูล (lib/roster.ts)

export type Level = 0 | 1 | 2 | 3;
export type Skill = {
  id: string;
  name: string;
  group: "basic" | "special";
  verify?: string; // เกณฑ์ของระดับ "ทำได้เอง": ทำอะไรให้ดูได้
  teach?: string; // เกณฑ์ของระดับ "สอนได้" ไม่ใส่ = ใช้เกณฑ์กลาง TEACH_DEFAULT
  courses?: string[]; // รหัสวิชาที่สอนเรื่องนี้ (CE 2569, CE 2564, Cyber) ใช้ลิงก์ไปห้องคุยของวิชา
};
export type Member = {
  id: string; // people.id ของการ์ดเป็นข้อความ คีย์ที่ไม่เปลี่ยน ใช้ในลิงก์ /members/<id>
  slug: string; // ชื่อโปรไฟล์ ใช้ในลิงก์หน้าสาธารณะ /profile/<slug>
  nick: string;
  fullName?: string; // ชื่อและนามสกุล สมาชิกที่เข้าสู่ระบบเห็นของทุกคน (person_names ใน 0028) ไม่มี = ยังไม่ได้ใส่
  firstName?: string; // ชื่อและนามสกุลแยกช่อง ใช้ในหน้าแก้โปรไฟล์ของเจ้าของ
  lastName?: string;
  namePublic?: boolean; // เจ้าของเปิดแสดงชื่อและนามสกุลในหน้าสาธารณะ
  year: string;
  track: string | null; // track id, null = ยังไม่ได้เลือกสาย
  consult: string;
  skills: Record<string, Level>;
  want: string[];
  image?: string; // รูปจากการ์ดในหน้าสาธารณะ
  // สามช่องนี้มาใน 0013 ไม่มี = ยังไม่มีข้อมูล
  verified?: Record<string, 2 | 3>; // ระดับที่ผ่านการตรวจของกรรมการ (จากผลงานที่ผ่าน) ต่างจาก skills ที่สมาชิกระบุเอง
  caps?: Record<string, Level>; // ระดับสูงสุดที่ตั้งเองได้ กรรมการตั้งตอนปรับระดับ
  notes?: Record<string, string>; // สมาชิกเขียนเองว่าทำอะไรได้ในทักษะนั้น
};
export type Track = { id: string; name: string };
export type TrackGroup = { name: string; tracks: Track[] };

export const LEVELS = ["ยังไม่เคยทำ", "กำลังเรียน", "ทำได้เอง", "สอนได้"] as const;
// เกณฑ์กลางของระดับ "สอนได้" ใช้กับทักษะที่ยังไม่ได้เขียนเกณฑ์ของตัวเอง ร่างโดย Claude รอกรรมการปรับ
export const TEACH_DEFAULT =
  "ผ่านเกณฑ์ทำได้เองแล้ว และสอนสมาชิกคนอื่นจนผ่านเกณฑ์ทำได้เองอย่างน้อยหนึ่งคน หรือเปิดรอบสอนเรื่องนี้แล้วมีผู้ผ่าน";
export const YEARS = ["ปี 1", "ปี 2", "ปี 3", "ปี 4", "ป.โท"];
// ใช้กับตัวกรองและหน้าของเจ้าของเอง ในรายชื่อของคนอื่นไม่แสดงข้อความนี้ซ้ำทุกแถว (สายที่ยังไม่เลือกคือช่องว่าง)
export const TRACK_UNSURE = "ยังไม่ได้เลือกสาย";

// ร่างรายชื่อสาย จัดกลุ่มตามโพสต์ CE Smart Career 2026 ที่มาอยู่ใน docs/career-paths.md
export const TRACK_GROUPS: TrackGroup[] = [
  {
    name: "Software",
    tracks: [
      { id: "frontend", name: "Frontend" },
      { id: "backend", name: "Backend" },
      { id: "mobile", name: "Mobile" },
      { id: "game", name: "Game" },
    ],
  },
  {
    name: "Data / AI",
    tracks: [
      { id: "data-analyst", name: "Data Analyst" },
      { id: "data-engineer", name: "Data Engineer" },
      { id: "machine-learning", name: "Machine Learning" },
    ],
  },
  {
    name: "Hardware / Infrastructure",
    tracks: [
      { id: "embedded", name: "Embedded" },
      { id: "pcb", name: "PCB" },
      { id: "fpga", name: "FPGA" },
      { id: "iot", name: "IoT" },
      { id: "network", name: "Network" },
      { id: "cloud-devops", name: "Cloud / DevOps" },
      { id: "cyber-security", name: "Cyber Security" },
      { id: "test-validation", name: "Test / Validation" },
      { id: "field-application", name: "Field Application" },
    ],
  },
  {
    name: "Non-Coding & Management",
    tracks: [
      { id: "business-analyst", name: "Business Analyst" },
      { id: "project-manager", name: "Project Manager" },
      { id: "ui-ux", name: "UI/UX" },
      { id: "qa-tester", name: "QA / Tester" },
    ],
  },
];

// ทักษะของแต่ละสาย (หัวข้อ ลำดับ และแหล่งอ้างอิง) อยู่ใน lib/roadmaps.ts

// พื้นฐาน = สิ่งที่สมาชิกทุกคนควรทำได้เอง ก่อนแยกไปตามสาย เรียงจากเรื่องที่ควรทำได้ก่อน
// วิธีตรวจเขียนเป็นงานที่ทำให้ดูได้จริง กรรมการหรือคนที่สอนได้เป็นคนดู
// รหัสเดิม (solder, breadboard, multimeter, datasheet, digital, mcu) คงไว้ ระดับที่สมาชิกบันทึกไว้แล้วจึงไม่หาย
export const DEFAULT_SKILLS: Skill[] = [
  {
    id: "safety",
    name: "ความปลอดภัยในแล็บและกันไฟฟ้าสถิต",
    group: "basic",
    verify:
      "บอกกฎของแล็บ จุดตัดไฟ และที่วางถังดับเพลิงได้ ใส่สายรัดข้อมือกันไฟฟ้าสถิตก่อนจับบอร์ด และถอดไฟก่อนแก้วงจรทุกครั้ง",
  },
  {
    id: "solder",
    name: "บัดกรีอุปกรณ์แบบเสียบขา",
    group: "basic",
    verify:
      "บัดกรี pin header 10 ขาและตัวต้านทาน 5 ตัวลงแผ่นปริ้นต์ รอยบัดกรีเงาเป็นรูปกรวย ไม่ลัดวงจรกัน แล้วถอดออกได้ด้วยที่ดูดตะกั่ว",
  },
  {
    id: "breadboard",
    name: "ต่อวงจรบนเบรดบอร์ด",
    group: "basic",
    verify:
      "ต่อ LED กับตัวต้านทานที่คำนวณค่าเอง และปุ่มกดแบบ pull-up ใช้งานได้ สายเดินเป็นระเบียบ อธิบายได้ว่ารูไหนต่อถึงกัน",
    courses: ["01076003", "01076107", "01076108"],
  },
  {
    id: "multimeter",
    name: "ใช้มัลติมิเตอร์",
    group: "basic",
    verify:
      "วัดแรงดัน กระแส และความต้านทานได้ถูกวิธี หาสายขาดด้วยโหมดเสียงต่อเนื่อง อธิบายได้ว่าทำไมห้ามวัดกระแสคร่อมแหล่งจ่าย",
    courses: ["01076003", "01076107", "01076108"],
  },
  {
    id: "psu",
    name: "ใช้แหล่งจ่ายไฟและจำกัดกระแส",
    group: "basic",
    verify:
      "ตั้งแรงดันและจำกัดกระแสก่อนต่อเข้าวงจร อ่านได้ว่าเครื่องเข้าโหมดจำกัดกระแสแล้ว และรู้ว่าต้องทำอะไรต่อ",
    courses: ["01076108"],
  },
  {
    id: "datasheet",
    name: "อ่าน datasheet และ pinout",
    group: "basic",
    verify:
      "ได้ชิปที่ไม่เคยเห็นหนึ่งตัว หาแรงดันทำงาน กระแสสูงสุดต่อขา และหน้าที่ของแต่ละขาได้ภายใน 10 นาที",
  },
  {
    id: "schematic",
    name: "อ่าน schematic",
    group: "basic",
    verify:
      "เปิด schematic ของบอร์ดพัฒนาที่แล็บใช้ แล้วอธิบายส่วนจ่ายไฟ วงจร reset และขาที่ต่อกับ LED บนบอร์ดได้",
    courses: ["01076003", "01076107"],
  },
  {
    id: "digital",
    name: "Digital logic พื้นฐาน",
    group: "basic",
    verify:
      "อธิบายระดับสัญญาณ 3.3V กับ 5V ว่าต่อกันตรง ๆ ได้เมื่อไร ทำไมต้องมี pull-up และเขียนตารางความจริงของวงจรเล็ก ๆ ได้",
    courses: ["01076006", "01076112", "01076113", "01476104"],
  },
  {
    id: "mcu",
    name: "เขียนโปรแกรมไมโครคอนโทรลเลอร์",
    group: "basic",
    verify:
      "เขียนโปรแกรมอ่านปุ่มและคุมความสว่าง LED ด้วย PWM บน Arduino หรือ STM32 แล้วอัปโหลดลงบอร์ดเองได้",
    courses: ["01076049", "01076050", "01076051"],
  },
  {
    id: "serial",
    name: "Debug ด้วย Serial",
    group: "basic",
    verify:
      "ส่งค่าจากเซนเซอร์ออก Serial Monitor ตั้ง baud rate ให้ตรงกัน และใช้ข้อความที่พิมพ์ออกมาหาว่าโปรแกรมค้างตรงไหน",
    courses: ["01076049", "01076050"],
  },
  {
    id: "git",
    name: "เก็บงานด้วย Git และเขียน README",
    group: "basic",
    verify:
      "สร้าง repo บน GitHub commit และ push งานของตัวเอง เขียน README ที่บอกวิธีต่อวงจรและรันโค้ดให้คนอื่นทำตามได้",
    courses: ["01076034"],
  },
  { id: "scope", name: "ออสซิลโลสโคป", group: "special" },
  { id: "pcb", name: "ออกแบบ PCB", group: "special" },
  { id: "stm32", name: "STM32", group: "special" },
  {
    id: "iot",
    name: "IoT และเซนเซอร์",
    group: "special",
    courses: ["01076053"],
  },
  {
    id: "rtos",
    name: "RTOS และระบบเวลาจริง",
    group: "special",
    courses: ["01076052"],
  },
  { id: "fpga", name: "FPGA", group: "special" },
  { id: "print3d", name: "3D printing", group: "special" },
];

// สมาชิกจริงอ่านจากฐานข้อมูลผ่าน lib/roster.ts รอบสอนอ่านผ่าน lib/sessions.ts

// แนวทางรายปี (แนวทาง ก ที่ Pentor เลือก 24 พ.ย. 2569): แต่ละปีเรียนวิชาอะไร และแล็บอยากให้ทำอะไรได้เพิ่ม
// รายการทักษะของแต่ละปีเป็นร่างแรกที่ Claude จัดจากความยากและลำดับวิชาในหลักสูตร รอกรรมการแล็บปรับ
// ปี 3 และ 4 ผูกกับสายที่สมาชิกเลือกในโปรไฟล์: ทำหัวข้อในแผนที่ของสายให้กรรมการรับรอง
export type YearGuide = {
  year: 1 | 2 | 3 | 4;
  focus: string;
  skills: string[]; // รหัสทักษะ
  trackNodes: number; // จำนวนหัวข้อในแผนที่ของสายที่ควรผ่านภายในปีนี้ (นับสะสม)
};

export const DEFAULT_YEAR_GUIDE: YearGuide[] = [
  {
    year: 1,
    focus: "จับเครื่องมือให้คล่องและปลอดภัย",
    skills: ["safety", "solder", "breadboard", "multimeter", "psu"],
    trackNodes: 0,
  },
  {
    year: 2,
    focus: "อ่านวงจรและเอกสารของชิปเป็น เก็บงานเป็นระบบ",
    skills: ["datasheet", "schematic", "digital", "git"],
    trackNodes: 0,
  },
  {
    year: 3,
    focus: "เขียนโปรแกรมบนบอร์ดได้ แล้วเลือกสายที่จะไปต่อ",
    skills: ["mcu", "serial"],
    trackNodes: 2,
  },
  {
    year: 4,
    focus: "ลงลึกในสายของตัวเอง และมีผลงานที่ให้คนอื่นดูได้",
    skills: [],
    trackNodes: 5,
  },
];
