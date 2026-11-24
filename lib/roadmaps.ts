// แผนที่ทักษะของแต่ละสาย: ทักษะไหนต้องรู้ก่อน และต่อยอดไปทักษะไหน
//
// ทุกสายมีแหล่งอ้างอิงใน source รายละเอียดการค้นอยู่ใน docs/career-paths.md
// 6 สายฮาร์ดแวร์แรกมาจาก Embedded Engineering Roadmap และประกาศงาน อีก 14 สายเพิ่มเมื่อ 24 พ.ย. 2569:
//   ชื่อหัวข้อเทียบกับรายการหัวข้อของ roadmap.sh (repo kamranahmedse/developer-roadmap โฟลเดอร์ roadmaps/<ชื่อ>/content)
//   สาย Business Analyst และ Project Manager ไม่มีใน roadmap.sh ใช้ BABOK Guide ของ IIBA และ PMBOK Guide ของ PMI
// Claude เป็นคนเลือกหัวข้อ (สายละราว 10 ถึง 14 จากหัวข้อเป็นร้อย) และจัดลำดับกับเส้นเชื่อม ยังไม่ได้ให้กรรมการแล็บตรวจ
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
export type SkillMap = { source: string; nodes: MapNode[]; note?: string };

export const ROOT_ID = "basics";
const root: MapNode = {
  id: ROOT_ID,
  name: "พื้นฐานของแล็บ",
  after: [],
  note: "เรื่องที่สมาชิกทุกคนทำได้ ก่อนแยกไปตามสาย",
};

// โหนดแบบสั้น: ไม่ใส่ after = ต่อจากพื้นฐานของแล็บ
const n = (id: string, name: string, ...after: string[]): MapNode => ({
  id,
  name,
  after: after.length ? after : [ROOT_ID],
});

// ค่าตั้งต้น กรรมการและหัวหน้าสายแก้ทับได้จากหน้าเว็บ อ่านผ่าน catalog เท่านั้น (ดูหัวไฟล์ lib/data.ts)
export const DEFAULT_SKILL_MAPS: Record<string, SkillMap> = {
  embedded: {
    source: "Embedded Engineering Roadmap (m3y54m) และประกาศงาน firmware ในไทย",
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
    source: "Embedded Engineering Roadmap หมวด Prototyping และบทความของ Altium",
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
    source: "FPGA / ASIC Engineering Roadmap และบทความอาชีพ FPGA",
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
    source:
      "Embedded Engineering Roadmap หมวด Protocols และ IoT และประกาศงาน IoT ในไทย",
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
    source: "ประกาศงาน hardware test engineer (ยังไม่มี roadmap)",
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
    source: "ประกาศงาน Field Application Engineer (ยังไม่มี roadmap)",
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
  frontend: {
    source: "roadmap.sh Frontend",
    nodes: [
      root,
      n("html-css", "HTML และ CSS"),
      n("git", "Git และ GitHub"),
      n("web", "HTTP, DNS และการทำงานของเบราว์เซอร์"),
      n("js", "JavaScript", "html-css"),
      n("a11y", "Accessibility", "html-css"),
      n("css-fw", "Tailwind หรือ CSS framework", "html-css"),
      n("pkg", "npm และ module bundler (Vite)", "js", "git"),
      n("ts", "TypeScript", "js"),
      n("security", "Web security: CORS, HTTPS, OWASP", "web", "js"),
      n("framework", "Framework (React, Vue หรือ Svelte)", "pkg"),
      n("test", "ทดสอบด้วย Vitest และ Playwright", "framework"),
      n("ssr", "SSR และ SSG (Next.js)", "framework", "web"),
      n("perf", "Performance และ Lighthouse", "framework"),
      n("deploy", "Deploy (Vercel, Netlify)", "ssr"),
    ],
  },
  backend: {
    source: "roadmap.sh Backend",
    nodes: [
      root,
      n("lang", "ภาษาหนึ่งภาษา (Go, Python, Java หรือ JavaScript)"),
      n("git", "Git และ GitHub"),
      n("web", "HTTP, DNS และการทำงานของอินเทอร์เน็ต"),
      n("db", "Relational database (PostgreSQL) และ SQL", "lang"),
      n("api", "REST และ JSON API", "lang", "web"),
      n("db-adv", "Index, transaction และ normalization", "db"),
      n("auth", "Authentication: JWT, OAuth, cookie", "api"),
      n("test", "Unit และ integration testing", "api"),
      n("cache", "Caching (Redis)", "api", "db"),
      n("broker", "Message broker (Kafka, RabbitMQ)", "api"),
      n("security", "Web security: OWASP, hashing, HTTPS", "auth"),
      n("cicd", "CI/CD", "test", "git"),
      n("scale", "Microservices, monitoring และการ scale", "cache", "broker"),
    ],
  },
  mobile: {
    source: "roadmap.sh Android, Flutter, iOS และ React Native",
    nodes: [
      root,
      n("lang", "เลือกทาง: Kotlin (Android), Swift (iOS) หรือ Dart (Flutter)"),
      n("git", "Git และ GitHub"),
      n("ui", "สร้าง UI: Jetpack Compose, SwiftUI หรือ Flutter widgets", "lang"),
      n("async", "งานแบบ asynchronous (coroutines, async/await)", "lang"),
      n("storage", "เก็บข้อมูลในเครื่อง (SQLite, shared preferences)", "lang"),
      n("nav", "Navigation และ lifecycle ของแอป", "ui"),
      n("state", "State management", "ui"),
      n("net", "เรียก REST API และแปลง JSON", "async"),
      n("arch", "Architecture: MVVM และ dependency injection", "state", "net"),
      n("firebase", "Firebase: authentication และ push notification", "net"),
      n("test", "Unit และ UI testing", "arch"),
      n("publish", "ปล่อยแอปขึ้น Play Store หรือ App Store", "test", "git"),
    ],
  },
  game: {
    source: "roadmap.sh Game Developer",
    nodes: [
      root,
      n("lang", "ภาษา C# หรือ C++"),
      n("math", "Game mathematics: vector, matrix, quaternion"),
      n("engine", "Game engine (Unity, Unreal หรือ Godot)", "lang"),
      n("graphics", "Computer graphics และ graphics pipeline", "math"),
      n("physics", "Game physics และ collision detection", "math", "engine"),
      n("animation", "Computer animation", "engine"),
      n("ai", "Game AI: state machine, behavior tree", "engine"),
      n("shader", "Shader (HLSL, GLSL)", "graphics"),
      n("api", "Graphics API (OpenGL, Vulkan, DirectX)", "graphics"),
      n(
        "lighting",
        "Lighting, shadow และ physically based rendering",
        "shader",
      ),
    ],
  },
  "data-analyst": {
    source: "roadmap.sh Data Analyst",
    nodes: [
      root,
      n("excel", "Excel: functions และ pivot table"),
      n("sql", "SQL"),
      n("stats", "สถิติเชิงพรรณนา: ค่ากลาง การกระจาย"),
      n("lang", "Python หรือ R"),
      n("collect", "เก็บข้อมูล: CSV, API, web scraping", "lang"),
      n("bi", "Tableau หรือ Power BI", "excel", "sql"),
      n("clean", "ทำความสะอาดข้อมูล (pandas)", "collect"),
      n("viz", "Data visualisation (matplotlib, seaborn)", "clean"),
      n("hypothesis", "Hypothesis testing และ correlation", "stats", "clean"),
      n("ml", "Machine learning เบื้องต้น: regression, clustering", "hypothesis"),
    ],
  },
  "data-engineer": {
    source: "roadmap.sh Data Engineer",
    nodes: [
      root,
      n("lang", "Python และ SQL"),
      n("linux", "Linux และ networking พื้นฐาน"),
      n("git", "Git และ GitHub"),
      n("db", "Database: relational และ NoSQL", "lang"),
      n("cloud", "Cloud: AWS, GCP หรือ Azure", "linux"),
      n("docker", "Docker และ Kubernetes", "linux"),
      n("model", "Data modelling และ normalization", "db"),
      n("pipeline", "Data pipeline: ETL และ ELT", "db"),
      n("warehouse", "Data warehouse และ data lake", "model"),
      n("orchestration", "Orchestration (Apache Airflow)", "pipeline"),
      n("streaming", "Messaging และ streaming (Apache Kafka)", "pipeline"),
      n("spark", "Apache Spark และ distributed computing", "pipeline"),
      n("cicd", "CI/CD และ Infrastructure as Code", "docker", "git"),
      n("quality", "Data quality, testing และ monitoring", "orchestration"),
    ],
  },
  "machine-learning": {
    source: "roadmap.sh Machine Learning",
    nodes: [
      root,
      n("math", "Linear algebra และ calculus"),
      n("stats", "Probability และ statistics"),
      n("python", "Python: NumPy, pandas, matplotlib"),
      n("prep", "Data cleaning และ feature engineering", "python"),
      n(
        "supervised",
        "Supervised learning: regression, classification (scikit-learn)",
        "math",
        "stats",
        "prep",
      ),
      n(
        "unsupervised",
        "Unsupervised learning: clustering, dimensionality reduction",
        "supervised",
      ),
      n("eval", "Model evaluation: cross-validation และ metrics", "supervised"),
      n("nn", "Neural network: forward และ back-propagation", "supervised"),
      n("dl", "Deep learning ด้วย PyTorch หรือ Keras", "nn"),
      n("rl", "Reinforcement learning", "nn"),
      n("cnn", "CNN: image classification", "dl"),
      n("seq", "RNN, LSTM และ attention", "dl"),
      n("nlp", "Natural language processing", "seq"),
    ],
  },
  network: {
    source: "roadmap.sh Network Engineer",
    nodes: [
      root,
      n("osi", "OSI model และ TCP/IP"),
      n("ip", "IP addressing และ subnetting", "osi"),
      n("devices", "Switch, router และ access point", "osi"),
      n("tools", "เครื่องมือ: ping, traceroute, nmap, packet analysis", "osi"),
      n("sim", "ฝึกบน simulator (Cisco Packet Tracer, GNS3)", "ip", "devices"),
      n("services", "DHCP, DNS และ NAT", "ip"),
      n("switching", "Switching: MAC address table, STP", "sim"),
      n("routing", "Routing: static, OSPF, BGP", "sim"),
      n(
        "wireless",
        "Wireless: วาง access point และ channel planning",
        "devices",
      ),
      n("security", "Firewall, ACL และ VPN", "routing", "services"),
      n("monitor", "Monitoring: SNMP, NetFlow", "services"),
      n("automation", "Network automation: Python, Ansible", "routing"),
      n("cloud", "Cloud networking", "security"),
    ],
  },
  "cloud-devops": {
    source: "roadmap.sh DevOps และ Cloud Computing",
    nodes: [
      root,
      n("lang", "เขียนสคริปต์: Python, Go หรือ Bash"),
      n("linux", "Linux และ terminal"),
      n("git", "Git และ GitHub"),
      n("net", "Networking และ protocols: DNS, HTTP, SSL/TLS", "linux"),
      n("docker", "Container (Docker)", "linux"),
      n("config", "Configuration management (Ansible)", "linux", "lang"),
      n("web", "Web server และ reverse proxy (Nginx)", "net"),
      n("cloud", "Cloud provider (AWS, Google Cloud หรือ Azure)", "net"),
      n("cicd", "CI/CD (GitHub Actions, GitLab CI)", "git", "docker"),
      n("iac", "Infrastructure as Code (Terraform)", "cloud"),
      n("k8s", "Kubernetes", "docker", "cloud"),
      n("secrets", "Secret management (Vault)", "cicd"),
      n("observability", "Monitoring และ logs (Prometheus, Grafana)", "k8s"),
      n("gitops", "GitOps (ArgoCD)", "k8s", "cicd"),
    ],
  },
  "cyber-security": {
    source: "roadmap.sh Cyber Security",
    nodes: [
      root,
      n("it", "Fundamental IT skills และ computer hardware"),
      n("os", "Operating systems: Linux และ Windows", "it"),
      n("net", "Networking: subnetting, ports และ protocols ที่ใช้บ่อย", "it"),
      n("script", "Scripting: Python และ Bash", "os"),
      n("concepts", "แนวคิดหลัก: zero trust, MFA, cyber kill chain", "os", "net"),
      n("tools", "เครื่องมือ: nmap, packet capture, Kali Linux", "net"),
      n("crypto", "Hashing, key exchange และ certificates", "concepts"),
      n(
        "attacks",
        "รูปแบบการโจมตี: MITM, DoS, buffer overflow, CSRF",
        "concepts",
      ),
      n(
        "harden",
        "OS hardening และ endpoint security (EDR, antivirus)",
        "concepts",
      ),
      n("netsec", "Firewall, IDS/IPS, DMZ และ VPN", "concepts"),
      n("compliance", "มาตรฐาน: NIST, ISO, CIS", "concepts"),
      n(
        "ir",
        "Incident response: identification, containment, eradication",
        "attacks",
      ),
      n("threat", "Threat hunting และ OSINT", "attacks"),
      n(
        "pentest",
        "Penetration testing (HackTheBox)",
        "attacks",
        "tools",
        "script",
      ),
      n("forensics", "Forensics: Autopsy, FTK Imager, memory dump", "ir"),
    ],
  },
  "business-analyst": {
    source: "BABOK Guide v3 ของ IIBA (knowledge areas และ techniques)",
    nodes: [
      root,
      n("stakeholder", "วิเคราะห์ผู้มีส่วนได้ส่วนเสีย (stakeholder map)"),
      n("elicit", "Elicitation: สัมภาษณ์ workshop และสังเกตการณ์", "stakeholder"),
      n(
        "strategy",
        "Strategy analysis: current state, future state และ gap",
        "stakeholder",
      ),
      n("process", "Process modelling (BPMN, flowchart)", "elicit"),
      n("requirements", "เขียน requirements: user story และ use case", "elicit"),
      n("plan", "วางแผนงาน BA: approach และ deliverables", "strategy"),
      n("data", "Data modelling (ER diagram)", "requirements"),
      n("prototype", "Prototyping และ wireframe", "requirements"),
      n("acceptance", "Acceptance criteria", "requirements"),
      n("prioritize", "Prioritization (MoSCoW)", "requirements", "strategy"),
      n(
        "lifecycle",
        "Requirements life cycle: trace, approve และ change",
        "prioritize",
      ),
      n(
        "evaluate",
        "Solution evaluation: วัดผลหลังส่งมอบ",
        "lifecycle",
        "acceptance",
      ),
    ],
  },
  "project-manager": {
    source:
      "PMBOK Guide ของ PMI (process groups และ knowledge areas) กับส่วน agile ของ roadmap.sh Product Manager",
    nodes: [
      root,
      n("charter", "เริ่มโครงการ: project charter และ stakeholder"),
      n("scope", "Scope และ WBS", "charter"),
      n("team", "ทีมและความรับผิดชอบ (RACI)", "charter"),
      n("agile", "Agile: Scrum และ Kanban", "charter"),
      n("schedule", "Schedule: Gantt chart และ critical path", "scope"),
      n("cost", "ประมาณงบและคุมต้นทุน", "scope"),
      n("risk", "Risk: ระบุ ประเมิน และแผนรับมือ", "scope"),
      n("quality", "Quality management", "scope"),
      n("communication", "Communication plan และรายงานสถานะ", "team"),
      n("tools", "เครื่องมือ: Jira, Trello, Notion", "agile", "schedule"),
      n("control", "ติดตามและควบคุม: change request", "schedule", "cost", "risk"),
      n("close", "ปิดโครงการและ retrospective", "control"),
    ],
  },
  "ui-ux": {
    source: "roadmap.sh UX Design และ Product Design",
    nodes: [
      root,
      n("research", "User research: persona และสัมภาษณ์ผู้ใช้"),
      n("business", "เข้าใจธุรกิจ: business model canvas, competitor analysis"),
      n("behavior", "Human decision making และ behavior design", "research"),
      n("flow", "User flow และ user stories", "research", "business"),
      n("wireframe", "Wireframe และ conceptual design", "flow"),
      n("figma", "Figma", "wireframe"),
      n("layout", "Good layout rules และ UI ที่อ่านง่าย", "wireframe", "behavior"),
      n("prototype", "Prototyping", "figma", "layout"),
      n("system", "Design system", "figma", "layout"),
      n("testing", "Usability testing และ A/B testing", "prototype"),
      n("measure", "วัดผลแล้วปรับปรุง", "testing"),
    ],
  },
  "qa-tester": {
    source: "roadmap.sh QA",
    nodes: [
      root,
      n("mindset", "QA mindset และพื้นฐานการทดสอบ"),
      n("sdlc", "SDLC: Waterfall, V-model, Agile และ Scrum"),
      n("manual", "Manual testing: test case และ test scenario", "mindset"),
      n("web", "HTML, CSS, JavaScript และ browser DevTools", "mindset"),
      n("types", "ชนิดการทดสอบ: functional, regression, smoke, UAT", "manual"),
      n("plan", "Test planning และ prioritization", "manual", "sdlc"),
      n("report", "รายงานบั๊กและจัดการงานทดสอบ (TestRail, Jira)", "manual"),
      n("api", "API testing (Postman)", "web"),
      n(
        "automation",
        "Frontend automation (Playwright, Cypress, Selenium)",
        "web",
        "types",
      ),
      n("performance", "Load และ performance testing (k6, JMeter)", "api"),
      n("security", "Security testing: OWASP Top 10", "api"),
      n("mobile", "Mobile automation (Appium)", "automation"),
      n("a11y", "Accessibility testing", "automation"),
      n("cicd", "รันเทสต์ใน CI/CD (Jenkins, GitLab CI)", "automation"),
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
