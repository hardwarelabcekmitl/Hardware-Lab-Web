-- ข้อความที่ผู้สมัครเห็นหลังส่งใบสมัครสำเร็จ เขียนแบบเดียวกับรายละเอียดของอีเวนต์ (แทรกรูปและลิงก์ได้)
-- ว่าง = ใช้ข้อความตั้งต้นของเว็บ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0016 ก่อน
alter table public.open_events add column if not exists done_message text;
alter table public.open_events drop constraint if exists open_events_done_message_len;
alter table public.open_events add constraint open_events_done_message_len
  check (char_length(done_message) <= 3000);
