// ข้อมูลตัวอย่างสำหรับโครงหน้าเท่านั้น ไม่ใช่สมาชิกจริงของแล็บ
// เมื่อต่อ Supabase แล้ว ไฟล์นี้จะถูกแทนด้วยการอ่านจากฐานข้อมูล (ดู supabase/schema.sql และ AGENTS.md)

export type Level = 0 | 1 | 2 | 3;
export type Skill = { id: string; name: string; group: "basic" | "special"; verify?: string };
export type Member = {
  id: string;
  nick: string;
  year: string;
  track: string | null; // track id, null = ยังไม่แน่ใจ
  consult: string;
  skills: Record<string, Level>;
  want: string[];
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

// ยังไม่มีระบบล็อกอิน ผู้ใช้ตัวอย่างที่ถือว่าล็อกอินอยู่คือ m01
export const ME_ID = "m01";

export const LEVELS = ["ยังไม่เคยทำ", "กำลังเรียน", "ทำได้เอง", "สอนได้"] as const;
export const YEARS = ["ปี 1", "ปี 2", "ปี 3", "ปี 4", "ศิษย์เก่า"];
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

export const MEMBERS: Member[] = [
  { id: "m01", nick: "ภูมิ", year: "ปี 3", track: "embedded", consult: "เริ่มต้นกับ STM32 และการอ่าน datasheet",
    skills: { solder: 2, breadboard: 3, multimeter: 2, datasheet: 3, digital: 2, mcu: 3, stm32: 2, iot: 1 }, want: ["pcb", "fpga"] },
  { id: "m02", nick: "มายด์", year: "ปี 1", track: null, consult: "",
    skills: { breadboard: 1, digital: 1 }, want: ["solder", "breadboard", "digital"] },
  { id: "m03", nick: "ต้นกล้า", year: "ปี 2", track: "pcb", consult: "การวางลายวงจรสองหน้า",
    skills: { solder: 3, breadboard: 2, multimeter: 3, datasheet: 2, digital: 2, mcu: 1, pcb: 2 }, want: ["stm32"] },
  { id: "m04", nick: "ไอซ์", year: "ปี 1", track: "iot", consult: "",
    skills: { breadboard: 2, multimeter: 1, mcu: 1 }, want: ["solder", "iot", "mcu"] },
  { id: "m05", nick: "เฟิร์น", year: "ปี 4", track: "fpga", consult: "Verilog และการทำ timing",
    skills: { solder: 2, breadboard: 3, multimeter: 3, datasheet: 3, digital: 3, mcu: 2, fpga: 3, pcb: 1 }, want: [] },
  { id: "m06", nick: "บีม", year: "ปี 2", track: "embedded", consult: "",
    skills: { solder: 1, breadboard: 2, multimeter: 2, datasheet: 1, digital: 2, mcu: 2 }, want: ["stm32", "pcb"] },
  { id: "m07", nick: "ปลื้ม", year: "ปี 3", track: "iot", consult: "ต่อเซนเซอร์กับบอร์ดและส่งข้อมูลขึ้นคลาวด์",
    skills: { solder: 3, breadboard: 3, multimeter: 2, datasheet: 2, digital: 2, mcu: 3, iot: 3, print3d: 2 }, want: ["fpga"] },
  { id: "m08", nick: "น้ำ", year: "ปี 1", track: null, consult: "",
    skills: {}, want: ["solder", "breadboard", "multimeter"] },
  { id: "m09", nick: "โอม", year: "ปี 2", track: "pcb", consult: "",
    skills: { solder: 2, breadboard: 2, multimeter: 2, datasheet: 1, digital: 1, pcb: 1, print3d: 3 }, want: ["pcb", "digital"] },
  { id: "m10", nick: "แพร", year: "ปี 3", track: "pcb", consult: "ออกแบบ PCB ตั้งแต่ schematic ถึงสั่งผลิต",
    skills: { solder: 3, breadboard: 2, multimeter: 3, datasheet: 3, digital: 2, mcu: 2, pcb: 3 }, want: ["iot"] },
  { id: "m11", nick: "เจมส์", year: "ศิษย์เก่า", track: "embedded", consult: "งาน firmware ในบริษัท และการเตรียมตัวฝึกงาน",
    skills: { solder: 3, breadboard: 3, multimeter: 3, datasheet: 3, digital: 3, mcu: 3, stm32: 3, pcb: 2 }, want: [] },
  { id: "m12", nick: "พลอย", year: "ปี 2", track: "iot", consult: "",
    skills: { solder: 1, breadboard: 2, multimeter: 1, digital: 2, mcu: 2, iot: 1 }, want: ["solder", "datasheet", "iot"] },
];

// รอบสอนตัวอย่าง ยังไม่มีการจองจริง
export const SESSIONS: Session[] = [
  { id: "s01", title: "บัดกรีครั้งแรก", skill: "solder", teacher: "m03", when: "ยังไม่กำหนดวัน", place: "ห้อง 503", seats: 8, joined: ["m02", "m04", "m08", "m12"] },
  { id: "s02", title: "เริ่มออกแบบ PCB ด้วย KiCad", skill: "pcb", teacher: "m10", when: "ยังไม่กำหนดวัน", place: "ห้อง 503", seats: 6, joined: ["m01", "m06", "m09"] },
];
