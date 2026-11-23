// ข้อมูลตัวอย่างสำหรับต้นแบบเท่านั้น ไม่ใช่สมาชิกจริงของแล็บ
// รายการทักษะและสายเฉพาะทางเป็นตัวอย่างชั่วคราว รอรายการจริงจากกรรมการแล็บ
// level: 0 ยังไม่เคยทำ, 1 กำลังเรียน, 2 ทำได้เอง, 3 สอนได้
window.HWLAB = {
  me: 'm01',
  levels: ['ยังไม่เคยทำ', 'กำลังเรียน', 'ทำได้เอง', 'สอนได้'],
  years: ['ปี 1', 'ปี 2', 'ปี 3', 'ปี 4', 'ศิษย์เก่า'],
  // ร่างรายชื่อสาย จัดกลุ่มตามโพสต์ CE Smart Career 2026 รอกรรมการแล็บยืนยัน ที่มาอยู่ใน docs/career-paths.md
  trackGroups: [
    { name: 'Software', tracks: ['Frontend', 'Backend', 'Mobile', 'Game'] },
    { name: 'Data / AI', tracks: ['Data Analyst', 'Data Engineer', 'Machine Learning'] },
    { name: 'Hardware / Infrastructure', tracks: ['Embedded', 'PCB', 'FPGA', 'IoT', 'Network', 'Cloud / DevOps', 'Cyber Security', 'Test / Validation', 'Field Application'] },
    { name: 'Non-Coding & Management', tracks: ['Business Analyst', 'Project Manager', 'UI/UX', 'QA / Tester'] }
  ],
  trackUnsure: 'ยังไม่แน่ใจ',
  skills: [
    { id: 'solder',     name: 'บัดกรี',                          group: 'basic' },
    { id: 'breadboard', name: 'ต่อวงจรบนเบรดบอร์ด',               group: 'basic' },
    { id: 'multimeter', name: 'ใช้มัลติมิเตอร์',                   group: 'basic' },
    { id: 'datasheet',  name: 'อ่าน datasheet',                   group: 'basic' },
    { id: 'digital',    name: 'Digital logic พื้นฐาน',             group: 'basic' },
    { id: 'mcu',        name: 'เขียนโปรแกรมไมโครคอนโทรลเลอร์',     group: 'basic' },
    { id: 'pcb',        name: 'ออกแบบ PCB',                       group: 'special' },
    { id: 'stm32',      name: 'STM32',                            group: 'special' },
    { id: 'iot',        name: 'IoT และเซนเซอร์',                   group: 'special' },
    { id: 'fpga',       name: 'FPGA',                             group: 'special' },
    { id: 'print3d',    name: '3D printing',                      group: 'special' }
  ],
  members: [
    { id: 'm01', nick: 'ภูมิ', year: 'ปี 3', track: 'Embedded', consult: 'เริ่มต้นกับ STM32 และการอ่าน datasheet',
      skills: { solder: 2, breadboard: 3, multimeter: 2, datasheet: 3, digital: 2, mcu: 3, stm32: 2, iot: 1 }, want: ['pcb', 'fpga'] },
    { id: 'm02', nick: 'มายด์', year: 'ปี 1', track: 'ยังไม่แน่ใจ', consult: '',
      skills: { breadboard: 1, digital: 1 }, want: ['solder', 'breadboard', 'digital'] },
    { id: 'm03', nick: 'ต้นกล้า', year: 'ปี 2', track: 'PCB', consult: 'การวางลายวงจรสองหน้า',
      skills: { solder: 3, breadboard: 2, multimeter: 3, datasheet: 2, digital: 2, mcu: 1, pcb: 2 }, want: ['stm32'] },
    { id: 'm04', nick: 'ไอซ์', year: 'ปี 1', track: 'IoT', consult: '',
      skills: { breadboard: 2, multimeter: 1, mcu: 1 }, want: ['solder', 'iot', 'mcu'] },
    { id: 'm05', nick: 'เฟิร์น', year: 'ปี 4', track: 'FPGA', consult: 'Verilog และการทำ timing',
      skills: { solder: 2, breadboard: 3, multimeter: 3, datasheet: 3, digital: 3, mcu: 2, fpga: 3, pcb: 1 }, want: [] },
    { id: 'm06', nick: 'บีม', year: 'ปี 2', track: 'Embedded', consult: '',
      skills: { solder: 1, breadboard: 2, multimeter: 2, datasheet: 1, digital: 2, mcu: 2 }, want: ['stm32', 'pcb'] },
    { id: 'm07', nick: 'ปลื้ม', year: 'ปี 3', track: 'IoT', consult: 'ต่อเซนเซอร์กับบอร์ดและส่งข้อมูลขึ้นคลาวด์',
      skills: { solder: 3, breadboard: 3, multimeter: 2, datasheet: 2, digital: 2, mcu: 3, iot: 3, print3d: 2 }, want: ['fpga'] },
    { id: 'm08', nick: 'น้ำ', year: 'ปี 1', track: 'ยังไม่แน่ใจ', consult: '',
      skills: {}, want: ['solder', 'breadboard', 'multimeter'] },
    { id: 'm09', nick: 'โอม', year: 'ปี 2', track: 'PCB', consult: '',
      skills: { solder: 2, breadboard: 2, multimeter: 2, datasheet: 1, digital: 1, pcb: 1, print3d: 3 }, want: ['pcb', 'digital'] },
    { id: 'm10', nick: 'แพร', year: 'ปี 3', track: 'PCB', consult: 'ออกแบบ PCB ตั้งแต่ schematic ถึงสั่งผลิต',
      skills: { solder: 3, breadboard: 2, multimeter: 3, datasheet: 3, digital: 2, mcu: 2, pcb: 3 }, want: ['iot'] },
    { id: 'm11', nick: 'เจมส์', year: 'ศิษย์เก่า', track: 'Embedded', consult: 'งาน firmware ในบริษัท และการเตรียมตัวฝึกงาน',
      skills: { solder: 3, breadboard: 3, multimeter: 3, datasheet: 3, digital: 3, mcu: 3, stm32: 3, pcb: 2 }, want: [] },
    { id: 'm12', nick: 'พลอย', year: 'ปี 2', track: 'IoT', consult: '',
      skills: { solder: 1, breadboard: 2, multimeter: 1, digital: 2, mcu: 2, iot: 1 }, want: ['solder', 'datasheet', 'iot'] }
  ]
};
