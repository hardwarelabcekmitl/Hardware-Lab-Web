// รายการทักษะ สาย และชนิดข้อมูลของหน้าหลังล็อกอิน
// รายการทักษะ (SKILLS) ยังเป็นร่าง รอรายการพื้นฐานจริงจากกรรมการแล็บ สมาชิกจริงอ่านจากฐานข้อมูล (lib/roster.ts)

export type Level = 0 | 1 | 2 | 3;
export type Skill = { id: string; name: string; group: "basic" | "special"; verify?: string };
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
export type Session = {
  id: string;
  title: string;
  skill: string;
  teacher: string;
  when: string;
  place: string;
  seats: number;
  joined: string[];
};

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
export const TRACK_SKILLS: Record<string, { source: string; skills: string[] }> = {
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
    source: "Embedded Engineering Roadmap หมวด Protocols และ IoT และประกาศงาน IoT ในไทย",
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
export const SKILLS: Skill[] = [
  { id: "solder", name: "บัดกรี", group: "basic" },
  { id: "breadboard", name: "ต่อวงจรบนเบรดบอร์ด", group: "basic" },
  { id: "multimeter", name: "ใช้มัลติมิเตอร์", group: "basic" },
  { id: "datasheet", name: "อ่าน datasheet", group: "basic" },
  { id: "digital", name: "Digital logic พื้นฐาน", group: "basic" },
  { id: "mcu", name: "เขียนโปรแกรมไมโครคอนโทรลเลอร์", group: "basic" },
  { id: "pcb", name: "ออกแบบ PCB", group: "special" },
  { id: "stm32", name: "STM32", group: "special" },
  { id: "iot", name: "IoT และเซนเซอร์", group: "special" },
  { id: "fpga", name: "FPGA", group: "special" },
  { id: "print3d", name: "3D printing", group: "special" },
];

// สมาชิกจริงอ่านจากฐานข้อมูลผ่าน lib/roster.ts ไม่มีรายชื่อในไฟล์นี้แล้ว
// รอบสอนยังไม่มีระบบ จึงเป็นรายการว่าง
export const SESSIONS: Session[] = [];
