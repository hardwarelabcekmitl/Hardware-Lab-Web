# สายอาชีพสำหรับสมาชิก Hardware Lab และทักษะที่แต่ละสายใช้

บันทึกค้นคว้าโดย Claude วันที่ 23 พ.ย. 2569 ใช้ประกอบการเลือก "สายเฉพาะทาง" ของเว็บ ยังไม่ใช่รายชื่อสายฉบับสุดท้าย

## ข้อจำกัดของข้อมูล

- roadmap.sh ไม่มี roadmap ด้านฮาร์ดแวร์หรือ embedded (ตรวจหน้า roadmap.sh/roadmaps วันที่ 23 พ.ย. 2569) ที่ใกล้ที่สุดคือ C Programming, C++, Linux, Git and GitHub, Python, Computer Science, Data Structures & Algorithms, Docker
- แหล่งหลักด้าน embedded คือ Embedded Engineering Roadmap ของ Meysam Parvizi บน GitHub ซึ่งทำตามแบบ roadmap.sh
- ประกาศงานในไทยที่ค้นเจอมีไม่กี่ตำแหน่ง บางประกาศปิดแล้ว และส่วนใหญ่ขอประสบการณ์ 2 ปีขึ้นไป จึงบอกได้ว่าบริษัทถามหาอะไร แต่บอกไม่ได้ว่าเด็กจบใหม่ต้องมีครบ
- ทักษะของสาย FPGA, PCB, ทดสอบ และ FAE มาจากบทความอาชีพและประกาศงานต่างประเทศ ไม่ใช่ข้อมูลตลาดไทย

## แกนกลางที่ทุกสายใช้

Embedded Engineering Roadmap แบ่งเป็นซอฟต์แวร์ ฮาร์ดแวร์ และ soft skills หัวข้อที่อยู่ในส่วนพื้นฐานของทุกสาย:

- อิเล็กทรอนิกส์: วงจรไฟฟ้า อุปกรณ์พื้นฐาน ดิจิตอล สถาปัตยกรรมคอมพิวเตอร์
- เครื่องมือวัด: มัลติมิเตอร์ ออสซิลโลสโคป logic analyzer
- การทำต้นแบบ: เบรดบอร์ด บัดกรีและ rework อ่านและออกแบบวงจรเบื้องต้น
- ภาษา C และไมโครคอนโทรลเลอร์: GPIO, ADC, Timer, PWM, Interrupt
- โปรโตคอลพื้นฐาน: UART, I2C, SPI
- Debugging และ version control

ข้อนี้ยืนยันการเอาเบรดบอร์ดและบัดกรีกลับเข้ารายการพื้นฐาน

## สายที่มีหลักฐานรองรับ

| สาย | ทำอะไร | ทักษะที่ต่อยอดจากแกนกลาง | รายการ Keep ของรุ่นพี่มีแค่ไหน |
|---|---|---|---|
| Firmware และ Embedded software | เขียนโปรแกรมบนไมโครคอนโทรลเลอร์ | C และ C++ ระดับลึก, STM32 หรือ ARM, RTOS, DMA, bootloader, CAN, ทดสอบด้วย Python | มี STM32, Timer, ADC, UART, PWM แต่ FreeRTOS ถูกตัดออก ทั้งที่ประกาศงานไทยถามหา RTOS |
| Hardware และ PCB design | ออกแบบวงจรและแผ่นวงจร | Schematic capture, layout, เครื่องมือ EDA, มาตรฐาน IPC, DFM, power และ clock, EMC, SMD rework | มี PCB design, อ่าน PCB layout, Datasheet, Regulator, Filter |
| FPGA และ Digital design | ออกแบบวงจรดิจิตอลด้วย HDL ต่อยอดไป IC design และ verification | Verilog หรือ VHDL, simulation และ testbench, timing (setup, hold, clock domain crossing), Vivado หรือ Quartus | มีแค่ "FPGA เบื้องต้น" กับหัวข้อ logic |
| IoT และอุปกรณ์เชื่อมต่อ | อุปกรณ์ที่ส่งข้อมูลขึ้นระบบ | BLE, Wi-Fi, LoRa, MQTT, RS-485 และ Modbus, OTA, ความปลอดภัย | มี ESP32 และ IoT protocols ส่วน Wireless ถูกตัดออก |

## สายที่ยังไม่อยู่ในรายการของใคร

| สาย | ทำอะไร | ต้องเรียนอะไร | เหมาะกับใคร |
|---|---|---|---|
| Test และ Validation engineer | ตรวจว่าบอร์ดและผลิตภัณฑ์ทำงานตามสเปก ทั้งในห้องทดลองและสายการผลิต | เครื่องมือวัดบนโต๊ะ, สคริปต์ทดสอบด้วย Python หรือ LabVIEW, บัดกรีและ hot air rework, Linux command line | คนที่ถนัดเครื่องมือและการหาจุดเสีย ทักษะตรงกับหมวด Tools ของแล็บมากที่สุด |
| Field Application Engineer (FAE) | ช่วยลูกค้าเลือกชิ้นส่วน แก้ปัญหาระดับบอร์ด และสอนการใช้ผลิตภัณฑ์ | พื้นอิเล็กทรอนิกส์ การอ่าน datasheet การนำเสนอและเขียนอธิบาย ภาษาอังกฤษ | คนที่ชอบคุยกับคนมากกว่านั่งออกแบบ มีตำแหน่งระดับเริ่มต้นที่ NXP และ Renesas |
| Embedded Linux และ Edge AI | ระบบบนบอร์ดที่รัน Linux และโมเดล AI | Linux, device driver, build system, การรันโมเดลบนอุปกรณ์ | คนที่มาจากสายซอฟต์แวร์แล้วอยากลงฮาร์ดแวร์ |
| ยานยนต์และหุ่นยนต์ | ECU, ระบบควบคุม, เซนเซอร์และแอคชูเอเตอร์ | CAN และ LIN, control theory, AUTOSAR | เป็นแขนงต่อจากสาย Firmware มากกว่าสายแยก |

## บริบทในไทย

- BOI นับโครงการเทคโนโลยีขั้นสูง 880 โครงการระหว่างปี 2566 ถึงกลางปี 2569 กลุ่มที่มากที่สุดคือ PCB 224 โครงการ มูลค่า 9.85 พันล้านดอลลาร์สหรัฐ
- ข่าวรายงานว่าโรงงานที่กำลังสร้างจะต้องการคนหลายหมื่นคน ตั้งแต่วิศวกรถึงช่างออกแบบวงจร และผู้วิเคราะห์เตือนว่าผลลัพธ์ขึ้นกับการมีวิศวกรเฉพาะทางพอ
- ตัวเลขเป้าผลิตบุคลากรต่างกันตามแหล่ง (80,000 คนในห้าปี กับ 230,000 คนในแผน 25 ปี) เทียบกันตรง ๆ ไม่ได้
- งานในโรงงาน PCB ส่วนใหญ่เป็นงานผลิตและทดสอบ ไม่ใช่งานออกแบบ จึงหนุนสาย Test มากกว่าสาย PCB design
- งาน IC design ในไทยมีจริงแต่น้อย เช่น Silicon Craft (ออกแบบวงจรดิจิตอลร่วมกับทีมแอนะล็อก, IC test development) และ Analog Devices ที่ชลบุรี (design verification)
- ประกาศงาน firmware ในไทย (Carrier ปทุมธานี, Electrolux ระยอง, งานยานยนต์และ IoT ในกรุงเทพฯ) ขอ Embedded C, STM32 หรือ ARM, RTOS, การใช้ออสซิลโลสโคปหรือ logic analyzer และบางตำแหน่งขอ BLE, Wi-Fi, MQTT, RS-485, Modbus

## ของที่รายการ Keep ตัดออกแต่แหล่งอื่นให้น้ำหนัก

- FreeRTOS (ประกาศงาน firmware ในไทยถามหา)
- Logic analyzer (อยู่ในแกนเครื่องมือวัดของ roadmap)
- Wireless: BLE, Wi-Fi, LoRa (สาย IoT)
- SMD soldering และ rework (สาย PCB และสาย Test)

## รายชื่อสายฉบับร่าง กว้างทั้งสาขา (เพิ่ม 23 พ.ย. 2569)

Pentor อยากให้มีสายมาก และให้รวมสายตามโพสต์ CE Smart Career 2026 ของ ce.kmitl ด้วย (Software, Data/AI, Hardware/Infrastructure, Non-Coding & Management)
รายชื่อนี้ใส่ไว้ในตัวกรอง "สาย" ของต้นแบบแล้ว ยังรอกรรมการแล็บยืนยัน

| กลุ่ม | สาย | roadmap ที่ใช้ดึงทักษะได้ |
|---|---|---|
| Software | Frontend | roadmap.sh Frontend |
| Software | Backend | roadmap.sh Backend |
| Software | Mobile | roadmap.sh Android, iOS, Flutter, React Native |
| Software | Game | roadmap.sh Game Developer |
| Data / AI | Data Analyst | roadmap.sh Data Analyst |
| Data / AI | Data Engineer | roadmap.sh Data Engineer |
| Data / AI | Machine Learning | roadmap.sh Machine Learning, AI Engineer |
| Hardware / Infrastructure | Embedded | Embedded Engineering Roadmap (m3y54m) |
| Hardware / Infrastructure | PCB | PCB Design Skill Tree (ลิงก์จาก m3y54m) และบทความของ Altium |
| Hardware / Infrastructure | FPGA | FPGA / ASIC Engineering Roadmap (อยู่ใน awesome-roadmaps) |
| Hardware / Infrastructure | IoT | หัวข้อ IoT ใน m3y54m ยังไม่มี roadmap เฉพาะ |
| Hardware / Infrastructure | Network | roadmap.sh Network Engineer |
| Hardware / Infrastructure | Cloud / DevOps | roadmap.sh Cloud Computing, DevOps |
| Hardware / Infrastructure | Cyber Security | roadmap.sh Cyber Security |
| Hardware / Infrastructure | Test / Validation | ยังไม่มี roadmap ใช้ประกาศงานเป็นแหล่ง |
| Hardware / Infrastructure | Field Application | ยังไม่มี roadmap ใช้ประกาศงานเป็นแหล่ง |
| Non-Coding & Management | Business Analyst | ไม่มีใน roadmap.sh ต้องใช้แหล่งอื่น เช่น BABOK ของ IIBA |
| Non-Coding & Management | Project Manager | roadmap.sh มี Product Manager กับ Engineering Manager ส่วน Project Manager ต้องใช้แหล่งอื่น เช่น PMI |
| Non-Coding & Management | UI/UX | roadmap.sh UX Design, Product Design |
| Non-Coding & Management | QA / Tester | roadmap.sh QA |

awesome-roadmaps (liuchong) มี 84 รายการ ส่วนใหญ่เป็นเว็บ มือถือ AI และ DevOps ที่เกี่ยวกับฮาร์ดแวร์มีสองรายการคือ Embedded Systems Engineering Roadmap (ตัวเดียวกับ m3y54m) และ FPGA / ASIC Engineering Roadmap

เรื่องที่ต้องคิดเมื่อมี 20 สาย:
- ถ้าทุกคนต้องกรอกทักษะของทุกสาย ฟอร์มจะยาวเกิน ควรให้เลือกสายที่สนใจก่อน แล้วเห็นเฉพาะพื้นฐานกับทักษะของสายนั้น
- สายที่ไม่ใช่ฮาร์ดแวร์อาจยังไม่มีใครในแล็บสอนได้ ซึ่งเว็บจะแสดงให้เห็นเป็นช่องว่าง
- ยังไม่ได้ดึงทักษะรายสาย ต้องทำทีละสายจาก roadmap ข้างบน

## แหล่งที่มา
- https://github.com/liuchong/awesome-roadmaps

- https://roadmap.sh/roadmaps
- https://github.com/m3y54m/Embedded-Engineering-Roadmap
- https://interrupt.memfault.com/blog/embedded-systems-roadmap-bridging-the-gap
- https://www.redlinegroup.com/insight-details/inside-fpga-engineering-jobs-the-skills-behind-complex-digital-systems
- https://climbtheladder.com/fpga-design-engineer-skills/
- https://resources.altium.com/p/what-does-it-take-to-be-a-pcb-layout-designer
- https://climbtheladder.com/how-to-become-a-pcb-designer-career-roadmap/
- https://jobs.carrier.com/en/job/pathum-thani/assoc-eng-firmware-and-embedded-software/29289/73312483136
- https://www.monster.co.th/job/electronic-firmware-engineer-electrolux-group-rayong-40587346
- https://th.jobsdb.com/stm32-jobs
- https://www.zippia.com/hardware-test-engineer-jobs/skills
- https://www.wayup.com/i-j-Renesas-Electronics-276199980616023/
- https://th.jobsdb.com/th/Silicon-Craft-Technology-jobs
- https://www.monster.co.th/job/design-verification-engineer-analog-devices-thailand-chon-buri-44425423
- https://www.boi.go.th/upload/content/PR144_2569EN.pdf
- https://www.nst.com.my/amp/business/economy/2026/08/1503841/thailand-attracts-us268bil-chip-electronics-investment-bids-supply
- https://www.nationthailand.com/news/policy/40060967

## ทักษะของ 14 สายที่เหลือ (เพิ่ม 24 พ.ย. 2569)

Pentor สั่งให้ใส่ทักษะให้ครบทุกสาย แผนที่อยู่ใน `lib/roadmaps.ts` วิธีทำ:

- เปิดรายการหัวข้อของแต่ละ roadmap จาก repo ของ roadmap.sh (`kamranahmedse/developer-roadmap` โฟลเดอร์ `roadmaps/<ชื่อ>/content` ชื่อไฟล์คือชื่อหัวข้อ) วันที่ 24 พ.ย. 2569
- roadmap ที่ใช้: frontend, backend, android และ flutter (สาย Mobile), game-developer, data-analyst, data-engineer, machine-learning, network-engineer, devops, cyber-security, ux-design, qa, product-manager (เฉพาะส่วน agile ของสาย Project Manager)
- แต่ละ roadmap มี 94 ถึง 302 หัวข้อ Claude เลือกมาสายละ 10 ถึง 15 หัวข้อที่เป็นแกน และรวมเครื่องมือที่ทำงานเดียวกันไว้ในหัวข้อเดียว การเลือกและการจัดลำดับเป็นการตัดสินของ Claude ยังไม่ได้ให้ใครตรวจ
- สาย Business Analyst ไม่มีใน roadmap.sh ใช้ knowledge areas และ techniques ของ BABOK Guide v3 (IIBA)
- สาย Project Manager ใช้ process groups และ knowledge areas ของ PMBOK Guide (PMI) สองแหล่งนี้ Claude เขียนจากความรู้เดิม ไม่ได้เปิดเล่มเทียบ

ข้อจำกัด: roadmap.sh เป็นมุมมองสากล ไม่ได้บอกว่าตลาดไทยถามหาอะไร และยังไม่ได้เทียบกับประกาศงานในไทยเหมือนที่ทำกับ 6 สายฮาร์ดแวร์

- https://github.com/kamranahmedse/developer-roadmap/tree/master/roadmaps
