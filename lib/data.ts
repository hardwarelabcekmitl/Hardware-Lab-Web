// รายการทักษะ สาย และชนิดข้อมูลของหน้าหลังล็อกอิน
// รายการทักษะ (SKILLS) เป็นร่างแรกที่ Claude เขียนตามที่ Pentor สั่ง (24 พ.ย. 2569) รอกรรมการแล็บปรับ สมาชิกจริงอ่านจากฐานข้อมูล (lib/roster.ts)

export type Level = 0 | 1 | 2 | 3;
export type Skill = {
  id: string;
  name: string;
  group: "basic" | "special";
  verify?: string; // ทำอะไรให้ดูได้ จึงนับว่า "ทำได้เอง"
  courses?: string[]; // รหัสวิชาที่สอนเรื่องนี้ (CE 2569, CE 2564, Cyber) ใช้ลิงก์ไปห้องคุยของวิชา
};
export type Member = {
  id: string; // slug ของการ์ดในตาราง people
  nick: string;
  year: string;
  track: string | null; // track id, null = ยังไม่แน่ใจ
  consult: string;
  skills: Record<string, Level>;
  want: string[];
  image?: string; // รูปจากการ์ดในหน้าสาธารณะ
};
export type Track = { id: string; name: string };
export type TrackGroup = { name: string; tracks: Track[] };

export const LEVELS = ["ยังไม่เคยทำ", "กำลังเรียน", "ทำได้เอง", "สอนได้"] as const;
export const YEARS = ["ปี 1", "ปี 2", "ปี 3", "ปี 4", "ป.โท"];
export const TRACK_UNSURE = "ยังไม่แน่ใจ";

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

// ทักษะรายสาย ดึงมาแล้ว 6 สายจากแหล่งใน docs/career-paths.md สายที่เหลือยังไม่ได้ดึง
export const TRACK_SKILLS: Record<
  string,
  { source: string; skills: string[] }
> = {
  embedded: {
    source: "Embedded Engineering Roadmap (m3y54m) และประกาศงาน firmware ในไทย",
    skills: [
      "ภาษา C บนไมโครคอนโทรลเลอร์",
      "GPIO",
      "Timer และ PWM",
      "ADC และ DAC",
      "Interrupt",
      "UART, I2C, SPI",
      "RTOS (FreeRTOS)",
      "DMA",
      "Debug ด้วย debugger และ logic analyzer",
      "Bootloader และการอัปเดต firmware",
    ],
  },
  pcb: {
    source: "Embedded Engineering Roadmap หมวด Prototyping และบทความของ Altium",
    skills: [
      "อ่านและเขียน schematic",
      "เลือกอุปกรณ์จาก datasheet",
      "วงจรจ่ายไฟ reset และ clock",
      "วาง layout และเดินลายด้วย KiCad",
      "Design rules และ DFM",
      "Decoupling และ grounding",
      "บัดกรี SMD และ rework",
      "สั่งผลิตและตรวจบอร์ด",
      "EMC เบื้องต้น",
    ],
  },
  fpga: {
    source: "FPGA / ASIC Engineering Roadmap และบทความอาชีพ FPGA",
    skills: [
      "Digital logic และ state machine",
      "Verilog หรือ VHDL",
      "Simulation และ testbench",
      "Synthesis และ place and route (Vivado หรือ Quartus)",
      "Timing: setup และ hold",
      "Clock domain crossing",
      "ใช้ IP core",
      "Debug บนบอร์ดจริง",
    ],
  },
  iot: {
    source:
      "Embedded Engineering Roadmap หมวด Protocols และ IoT และประกาศงาน IoT ในไทย",
    skills: [
      "ESP32 กับ Wi-Fi",
      "Bluetooth LE",
      "LoRa และ LoRaWAN",
      "MQTT",
      "HTTP และ REST",
      "RS-485 และ Modbus",
      "ต่อเซนเซอร์และอ่านค่า",
      "อัปเดต firmware ผ่านอากาศ (OTA)",
      "ความปลอดภัยของอุปกรณ์",
    ],
  },
  "test-validation": {
    source: "ประกาศงาน hardware test engineer (ยังไม่มี roadmap)",
    skills: [
      "มัลติมิเตอร์และ power supply",
      "ออสซิลโลสโคป",
      "Logic analyzer",
      "Function generator",
      "สคริปต์ทดสอบด้วย Python",
      "LabVIEW หรือ TestStand",
      "บัดกรีและ hot air rework",
      "Linux command line",
      "เขียนแผนทดสอบและรายงานผล",
    ],
  },
  "field-application": {
    source: "ประกาศงาน Field Application Engineer (ยังไม่มี roadmap)",
    skills: [
      "อ่าน datasheet และช่วยเลือกอุปกรณ์",
      "ทดสอบและแก้ปัญหาระดับบอร์ด",
      "อธิบายเรื่องเทคนิคให้ลูกค้าเข้าใจ",
      "นำเสนอและสอนการใช้งาน",
      "เขียนเอกสารเทคนิค",
      "ภาษาอังกฤษสำหรับงานเทคนิค",
      "เก็บปัญหาจากลูกค้ากลับมาให้ทีม",
    ],
  },
};

// รายการพื้นฐานเป็นตัวอย่าง 6 ข้อ รอรายการจริงและวิธีตรวจจากกรรมการแล็บ
// พื้นฐาน = สิ่งที่สมาชิกทุกคนควรทำได้เอง ก่อนแยกไปตามสาย เรียงจากเรื่องที่ควรทำได้ก่อน
// วิธีตรวจเขียนเป็นงานที่ทำให้ดูได้จริง กรรมการหรือคนที่สอนได้เป็นคนดู
// รหัสเดิม (solder, breadboard, multimeter, datasheet, digital, mcu) คงไว้ ระดับที่สมาชิกบันทึกไว้แล้วจึงไม่หาย
export const SKILLS: Skill[] = [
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
