import { Shell } from "@/components/shell";

// ทุกหน้าในโฟลเดอร์ (app) ใช้โครงเดียวกัน: แถบบน แถบไอคอน และพื้นที่การ์ด
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
