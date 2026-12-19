-- รายการฟีเจอร์ของเว็บแล็บ: มีอะไรใช้ได้แล้ว กำลังทำ และวางแผนไว้ (Pentor สั่ง 19 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
--
-- เหตุผล: สมาชิก (โดยเฉพาะกลุ่ม HW TNT ที่ทำโปรเจกต์ให้แล็บ) ควรเห็นว่าเว็บทำเรื่องไหนอยู่แล้วหรือกำลังจะทำ จะได้ไม่ทำซ้ำกัน
-- สมาชิกที่เข้าสู่ระบบอ่านได้ทุกคน กรรมการเพิ่ม แก้ และลบได้จากหน้า /features
-- status: live ใช้ได้แล้ว, building กำลังทำ, planned วางแผนไว้, idea กำลังพิจารณา

create table if not exists public.web_features (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(btrim(title)) between 2 and 80),
  detail     text not null default '' check (char_length(detail) <= 300),
  status     text not null default 'planned' check (status in ('live', 'building', 'planned', 'idea')),
  href       text check (href is null or href ~ '^/[A-Za-z0-9/_-]{0,80}$'),   -- หน้าในเว็บที่เปิดดูได้ (ถ้ามี)
  owner      text not null default '' check (char_length(owner) <= 60),      -- ผู้ที่ควรคุยด้วยเรื่องนี้ (ชื่อเล่น)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.web_features enable row level security;
drop policy if exists "members read web features" on public.web_features;
create policy "members read web features" on public.web_features
  for select to authenticated using (public.is_member());
drop policy if exists "committee writes web features" on public.web_features;
create policy "committee writes web features" on public.web_features
  for all to authenticated using (public.is_committee()) with check (public.is_committee());
revoke all on public.web_features from anon;
grant select, insert, update, delete on public.web_features to authenticated;

-- รายการตั้งต้น ใส่เฉพาะตอนตารางยังว่าง (รันซ้ำจะไม่เพิ่มซ้ำ และไม่ทับสิ่งที่กรรมการแก้ไว้)
insert into public.web_features (title, detail, status, href)
select v.title, v.detail, v.status, v.href
from (values
  ('รายชื่อสมาชิกและระดับทักษะ', 'ดูว่าสมาชิกแต่ละคนทำอะไรได้ สอนเรื่องใดได้ และอยากเรียนเรื่องใด', 'live', '/members'),
  ('พื้นฐานและแผนที่ทักษะของแต่ละสาย', 'ทักษะพื้นฐานที่ทุกคนควรทำได้ และลำดับหัวข้อที่ควรเรียนของ 20 สาย', 'live', '/basics'),
  ('รอบสอน', 'เปิดรอบสอน ลงชื่อ จำกัดที่นั่ง และเช็กชื่อหลังจบรอบ', 'live', '/sessions'),
  ('ปฏิทินแล็บ', 'กิจกรรม รอบสอน และกำหนดส่งของงาน รวมในปฏิทินเดียว', 'live', '/calendar'),
  ('งานของแล็บ', 'กระดานงาน ทีม หน้าที่ และห้องคุยของแต่ละงาน', 'live', '/projects'),
  ('คู่มือ', 'วิธีทำ บทเรียนจากงาน และคู่มือแล็บ สมาชิกทุกคนเขียนได้', 'live', '/guides'),
  ('อีเวนต์รับสมัครพร้อมฟอร์ม', 'หน้าสาธารณะสำหรับรับสมัคร เช่น รับสมาชิกใหม่ หรือค่าย ดาวน์โหลดใบสมัครเป็น Excel ได้', 'live', '/events'),
  ('คลังบอร์ดเกม', 'หน้าสาธารณะรวมบอร์ดเกมของแล็บ กรองตามจำนวนผู้เล่น เวลา และแนวเกม มี QR ให้สแกน', 'live', '/games'),
  ('ทะเบียนอุปกรณ์ห้อง 503 และยืมคืน', 'รายการอุปกรณ์ รหัสตำแหน่งจัดเก็บ การขอยืมที่ต้องมีคนอนุมัติ และการยืมของผู้ที่ไม่ใช่สมาชิก เขียนแล้ว รอนำขึ้นเว็บหลังจัดห้อง', 'building', null),
  ('ผังห้อง 503 แบบ 3 มิติ', 'ผังห้องที่จัดวางตู้และโต๊ะได้ ค้นหาอุปกรณ์แล้วชี้ตู้ที่เก็บ เขียนแล้ว รอนำขึ้นเว็บ', 'building', null),
  ('รายการของที่ต้องซื้อ', 'ดึงของที่หมด ชำรุด หรือไม่พอจากทะเบียนอุปกรณ์ รวมกับคำขอจากสมาชิก', 'planned', null),
  ('จองคิวเครื่องพิมพ์ 3 มิติ', 'จองช่วงเวลาใช้เครื่อง และบันทึกการใช้เส้นพลาสติก', 'planned', null),
  ('ใบคะแนนกรรมการ HW TNT', 'กรรมการให้คะแนนแต่ละกลุ่มตามเกณฑ์ แล้วรวมคะแนนให้อัตโนมัติ', 'planned', null),
  ('ยืมบอร์ดเกม', 'ต่อจากคลังบอร์ดเกม ยังไม่ได้กำหนดกติกาการยืม', 'planned', null),
  ('ควบคุมอุปกรณ์ในห้องแล็บ', 'เปิดปิดไฟ แอร์ และดูสถานะห้องจากเว็บ มีระบบเดิมของอีกทีมอยู่ ต้องคุยกันก่อน', 'idea', null),
  ('แจ้งเตือนออกนอกเว็บ', 'ส่งการแจ้งเตือนทาง LINE หรืออีเมล ตอนนี้มีเฉพาะกระดิ่งในเว็บ', 'idea', null)
) as v (title, detail, status, href)
where not exists (select 1 from public.web_features);
