// แท็บของหน้าที่เปิดค้างไว้ในแถบบน (โปรไฟล์สมาชิก หน้าสาย) เปิดได้หลายแท็บพร้อมกัน
// เก็บใน sessionStorage จึงอยู่ต่อเมื่อโหลดหน้าใหม่ และหายเมื่อปิดแท็บของเบราว์เซอร์
// ใช้กับ useSyncExternalStore ใน components/shell.tsx
export type OpenTab = { href: string; label: string; section: string };

const KEY = "hwlab-tabs";
const MAX = 6; // เปิดเกินนี้ แท็บเก่าสุดจะถูกปิด
const EMPTY: OpenTab[] = [];
let tabs: OpenTab[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const emit = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(tabs));
  } catch {
    // เก็บไม่ได้ก็ยังใช้แท็บได้ในหน้านี้
  }
  listeners.forEach((l) => l());
};

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(saved) && saved.length) {
      tabs = saved
        .filter(
          (t) =>
            t &&
            typeof t.href === "string" &&
            typeof t.label === "string" &&
            typeof t.section === "string",
        )
        .slice(-MAX);
      queueMicrotask(() => listeners.forEach((l) => l()));
    }
  } catch {
    // ข้อมูลเสีย เริ่มจากว่าง
  }
}

export const tabStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    load();
    return () => listeners.delete(listener);
  },
  get: () => tabs,
  getServer: () => EMPTY,
  open(tab: OpenTab) {
    load();
    const i = tabs.findIndex((t) => t.href === tab.href);
    if (i >= 0 && tabs[i].label === tab.label) return;
    tabs =
      i >= 0
        ? tabs.map((t, k) => (k === i ? tab : t))
        : [...tabs, tab].slice(-MAX);
    emit();
  },
  close(href: string) {
    tabs = tabs.filter((t) => t.href !== href);
    emit();
  },
};
