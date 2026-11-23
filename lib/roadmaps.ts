// แผนที่ทักษะของแต่ละสาย: ทักษะไหนต้องรู้ก่อน และต่อยอดไปทักษะไหน
//
// ชื่อทักษะมาจาก TRACK_SKILLS ใน lib/data.ts (มีแหล่งอ้างอิงของแต่ละสาย)
// ลำดับและเส้นเชื่อม Claude จัดตามลำดับของ roadmap ต้นทาง (24 พ.ย. 2569) ยังไม่ได้ให้กรรมการแล็บตรวจ
// ทุกสายเริ่มจากโหนด "พื้นฐานของแล็บ" ซึ่งชี้ไปหน้า /basics (ขีดบนของตัว T)
//
// เพิ่มสายใหม่: ใส่ node ทุกตัวพร้อม after (รหัสของทักษะที่ต้องรู้ก่อน) ห้ามมีวงวน
// ขั้น (คอลัมน์) คำนวณเองจากความยาวของทางที่ยาวที่สุดจากพื้นฐาน ไม่ต้องใส่เอง
export type MapNode = {
  id: string;
  name: string;
  after: string[];
  note?: string;
};
export type SkillMap = { nodes: MapNode[]; note?: string };

export const ROOT_ID = "basics";
const root: MapNode = {
  id: ROOT_ID,
  name: "พื้นฐานของแล็บ",
  after: [],
  note: "เรื่องที่ทุกคนในแล็บทำได้ ก่อนแยกไปตามสาย",
};

export const SKILL_MAPS: Record<string, SkillMap> = {
  embedded: {
    nodes: [
      root,
      { id: "c", name: "ภาษา C บนไมโครคอนโทรลเลอร์", after: [ROOT_ID] },
      { id: "gpio", name: "GPIO", after: ["c"] },
      { id: "timer", name: "Timer และ PWM", after: ["gpio"] },
      { id: "adc", name: "ADC และ DAC", after: ["gpio"] },
      { id: "comm", name: "UART, I2C, SPI", after: ["gpio"] },
      { id: "irq", name: "Interrupt", after: ["timer"] },
      {
        id: "debug",
        name: "Debug ด้วย debugger และ logic analyzer",
        after: ["comm", "irq"],
      },
      { id: "dma", name: "DMA", after: ["irq", "comm"] },
      { id: "rtos", name: "RTOS (FreeRTOS)", after: ["irq"] },
      {
        id: "boot",
        name: "Bootloader และการอัปเดต firmware",
        after: ["comm", "debug"],
      },
    ],
  },
  pcb: {
    nodes: [
      root,
      { id: "sch", name: "อ่านและเขียน schematic", after: [ROOT_ID] },
      { id: "smd", name: "บัดกรี SMD และ rework", after: [ROOT_ID] },
      { id: "part", name: "เลือกอุปกรณ์จาก datasheet", after: ["sch"] },
      { id: "layout", name: "วาง layout และเดินลายด้วย KiCad", after: ["sch"] },
      { id: "power", name: "วงจรจ่ายไฟ reset และ clock", after: ["part"] },
      { id: "rules", name: "Design rules และ DFM", after: ["layout"] },
      {
        id: "decap",
        name: "Decoupling และ grounding",
        after: ["power", "layout"],
      },
      { id: "fab", name: "สั่งผลิตและตรวจบอร์ด", after: ["rules", "smd"] },
      { id: "emc", name: "EMC เบื้องต้น", after: ["decap"] },
    ],
  },
  fpga: {
    nodes: [
      root,
      {
        id: "logic",
        name: "Digital logic และ state machine",
        after: [ROOT_ID],
      },
      { id: "hdl", name: "Verilog หรือ VHDL", after: ["logic"] },
      { id: "sim", name: "Simulation และ testbench", after: ["hdl"] },
      {
        id: "synth",
        name: "Synthesis และ place and route (Vivado หรือ Quartus)",
        after: ["sim"],
      },
      { id: "timing", name: "Timing: setup และ hold", after: ["synth"] },
      { id: "ip", name: "ใช้ IP core", after: ["synth"] },
      { id: "cdc", name: "Clock domain crossing", after: ["timing"] },
      { id: "board", name: "Debug บนบอร์ดจริง", after: ["timing", "ip"] },
    ],
  },
  iot: {
    nodes: [
      root,
      { id: "sensor", name: "ต่อเซนเซอร์และอ่านค่า", after: [ROOT_ID] },
      { id: "esp", name: "ESP32 กับ Wi-Fi", after: ["sensor"] },
      { id: "lora", name: "LoRa และ LoRaWAN", after: ["sensor"] },
      { id: "modbus", name: "RS-485 และ Modbus", after: ["sensor"] },
      { id: "ble", name: "Bluetooth LE", after: ["esp"] },
      { id: "http", name: "HTTP และ REST", after: ["esp"] },
      { id: "mqtt", name: "MQTT", after: ["esp"] },
      { id: "ota", name: "อัปเดต firmware ผ่านอากาศ (OTA)", after: ["http"] },
      { id: "sec", name: "ความปลอดภัยของอุปกรณ์", after: ["mqtt", "ota"] },
    ],
  },
  "test-validation": {
    nodes: [
      root,
      { id: "meter", name: "มัลติมิเตอร์และ power supply", after: [ROOT_ID] },
      { id: "rework", name: "บัดกรีและ hot air rework", after: [ROOT_ID] },
      { id: "linux", name: "Linux command line", after: [ROOT_ID] },
      { id: "scope", name: "ออสซิลโลสโคป", after: ["meter"] },
      { id: "fgen", name: "Function generator", after: ["scope"] },
      { id: "la", name: "Logic analyzer", after: ["scope"] },
      { id: "py", name: "สคริปต์ทดสอบด้วย Python", after: ["linux", "scope"] },
      { id: "labview", name: "LabVIEW หรือ TestStand", after: ["py"] },
      { id: "plan", name: "เขียนแผนทดสอบและรายงานผล", after: ["py", "la"] },
    ],
  },
  "field-application": {
    nodes: [
      root,
      { id: "ds", name: "อ่าน datasheet และช่วยเลือกอุปกรณ์", after: [ROOT_ID] },
      { id: "eng", name: "ภาษาอังกฤษสำหรับงานเทคนิค", after: [ROOT_ID] },
      { id: "board", name: "ทดสอบและแก้ปัญหาระดับบอร์ด", after: ["ds"] },
      {
        id: "explain",
        name: "อธิบายเรื่องเทคนิคให้ลูกค้าเข้าใจ",
        after: ["ds", "eng"],
      },
      { id: "doc", name: "เขียนเอกสารเทคนิค", after: ["eng", "board"] },
      { id: "present", name: "นำเสนอและสอนการใช้งาน", after: ["explain"] },
      {
        id: "feedback",
        name: "เก็บปัญหาจากลูกค้ากลับมาให้ทีม",
        after: ["explain", "board"],
      },
    ],
  },
};

// ขั้นของแต่ละโหนด = ความยาวของทางที่ยาวที่สุดจากพื้นฐาน
export function stagesOf(map: SkillMap): Record<string, number> {
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const memo: Record<string, number> = {};
  const depth = (id: string, seen: Set<string>): number => {
    if (id in memo) return memo[id];
    if (seen.has(id)) throw new Error(`แผนที่ทักษะมีวงวนที่ ${id}`);
    const n = byId.get(id);
    if (!n) throw new Error(`ไม่พบทักษะ ${id}`);
    seen.add(id);
    memo[id] = n.after.length
      ? 1 + Math.max(...n.after.map((a) => depth(a, seen)))
      : 0;
    seen.delete(id);
    return memo[id];
  };
  map.nodes.forEach((n) => depth(n.id, new Set()));
  return memo;
}
