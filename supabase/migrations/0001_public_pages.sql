-- หน้าสาธารณะของเว็บแล็บ: ตารางกิจกรรมและตารางสมาชิกที่แสดงในหน้าแรก พร้อมข้อมูลตั้งต้น
-- วิธีใช้: เปิด SQL Editor ใน Supabase วางทั้งไฟล์แล้วกด Run
-- รันซ้ำได้ ตารางที่มีอยู่แล้วจะไม่ถูกสร้างซ้ำ และแถวที่มีอยู่แล้วจะไม่ถูกเขียนทับ
--
-- สิทธิ์: คนนอกและสมาชิกอ่านได้เฉพาะแถวที่ is_public เป็น true
-- ยังไม่มีสิทธิ์เขียนจากหน้าเว็บ ตอนนี้แก้ข้อมูลได้จากหน้า Table Editor ของ Supabase เท่านั้น
-- ตารางนี้เก็บเฉพาะข้อมูลที่ตั้งใจเปิดเผย อีเมลและข้อมูลส่วนตัวของสมาชิกจะอยู่ในตารางอื่นเมื่อทำระบบล็อกอิน

create table if not exists public.activities (
  slug       text primary key,                 -- ใช้ในลิงก์ /activities/<slug>
  title      text not null,
  tag        text not null,                    -- ป้ายบนการ์ด เช่น 'กิจกรรม 2026'
  client     text,                             -- ทำให้ใครหรือร่วมกับใคร
  date_text  text,                             -- วันที่แบบข้อความ เช่น '19 ถึง 21 พ.ย. 2026'
  detail     text,                             -- คำอธิบายในหน้ารายละเอียด เว้นวรรคตรงที่ยอมให้ขึ้นบรรทัดใหม่
  cover      text,                             -- ทางของรูปปก
  gallery    text[] not null default '{}',     -- รูปเพิ่มในหน้ารายละเอียด
  is_public  boolean not null default true,
  sort       int not null default 0,           -- เลขน้อยขึ้นก่อน
  created_at timestamptz not null default now()
);

create table if not exists public.people (
  slug       text primary key,                 -- ใช้ในลิงก์ /people/<slug>
  nickname   text not null,
  year       text not null check (year in ('1', '2', '3', '4', 'alumni')),
  photo      text,                             -- ทางของรูป
  is_public  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.activities enable row level security;
alter table public.people enable row level security;

drop policy if exists "read public activities" on public.activities;
create policy "read public activities" on public.activities
  for select to anon, authenticated using (is_public);

drop policy if exists "read public people" on public.people;
create policy "read public people" on public.people
  for select to anon, authenticated using (is_public);

grant select on public.activities, public.people to anon, authenticated;

-- ข้อมูลตั้งต้น ตรงกับ lib/landing.ts ณ วันที่ 23 พ.ย. 2569
insert into public.activities (slug, title, tag, date_text, cover, sort) values
  ('hardware-training-2026', 'Hardware Training 2026', 'กิจกรรม 2026', null, '/landing/work-hardware-training-2026.jpg', 1),
  ('cego-5', 'CE:GO 5', 'กิจกรรม 2026', '19 ถึง 21 พ.ย. 2026', '/landing/work-cego-5.jpg', 2)
on conflict (slug) do nothing;

insert into public.people (slug, nickname, year, photo) values
  ('y4-iq', 'IQ', '4', '/landing/people/y4-iq.jpg'),
  ('y4-ice', 'ไอซ์', '4', '/landing/people/y4-ice.jpg'),
  ('y4-in', 'อิ๊น', '4', '/landing/people/y4-in.jpg'),
  ('y4-alice', 'อลิส', '4', '/landing/people/y4-alice.jpg'),
  ('y4-tim', 'ทิม', '4', '/landing/people/y4-tim.jpg'),
  ('y4-te', 'เต', '4', '/landing/people/y4-te.jpg'),
  ('y3-pentor', 'เป็นต่อ', '3', '/landing/people/y3-pentor.jpg'),
  ('y3-ice', 'ไอซ์', '3', '/landing/people/y3-ice.jpg'),
  ('y3-am', 'แอม', '3', '/landing/people/y3-am.jpg'),
  ('y3-earth', 'เอิร์ท', '3', '/landing/people/y3-earth.jpg'),
  ('y3-ishi', 'อิชิ', '3', '/landing/people/y3-ishi.jpg'),
  ('y3-mook', 'มุก', '3', '/landing/people/y3-mook.jpg'),
  ('y3-punch', 'พั้นช์', '3', '/landing/people/y3-punch.jpg'),
  ('y3-best', 'เบสท์', '3', '/landing/people/y3-best.jpg'),
  ('y3-tin', 'ติน', '3', '/landing/people/y3-tin.jpg'),
  ('y3-diew', 'เดียว', '3', '/landing/people/y3-diew.jpg'),
  ('y3-guide', 'ไกด์', '3', '/landing/people/y3-guide.jpg'),
  ('y3-heng', 'เฮง', '3', '/landing/people/y3-heng.jpg'),
  ('y3-idea', 'ไอเดีย', '3', '/landing/people/y3-idea.jpg'),
  ('y3-te', 'เต', '3', '/landing/people/y3-te.jpg'),
  ('y3-tata', 'ตาต้า', '3', '/landing/people/y3-tata.jpg'),
  ('y3-cat', 'แคท', '3', '/landing/people/y3-cat.jpg'),
  ('y3-ken', 'เคน', '3', '/landing/people/y3-ken.jpg'),
  ('y3-gatjang', 'กัตจัง', '3', '/landing/people/y3-gatjang.jpg'),
  ('y2-valen', 'วาเลน', '2', '/landing/people/y2-valen.jpg'),
  ('y2-yam', 'แยม', '2', '/landing/people/y2-yam.jpg'),
  ('y2-nice', 'ไนซ์', '2', '/landing/people/y2-nice.jpg'),
  ('y2-tam', 'แตม', '2', '/landing/people/y2-tam.jpg'),
  ('y2-zack', 'แซ๊ก', '2', '/landing/people/y2-zack.jpg'),
  ('y2-kao', 'เก้า', '2', '/landing/people/y2-kao.jpg'),
  ('y2-ice', 'ไอซ์', '2', '/landing/people/y2-ice.jpg'),
  ('y2-mor', 'หมอ', '2', '/landing/people/y2-mor.jpg'),
  ('y2-lenny', 'เลนนี่', '2', '/landing/people/y2-lenny.jpg'),
  ('y2-phuenkler', 'เพื่อนเกลอ', '2', '/landing/people/y2-phuenkler.jpg'),
  ('y2-prompt', 'พร้อมท์', '2', '/landing/people/y2-prompt.jpg'),
  ('y2-poon', 'ปุ๊น', '2', '/landing/people/y2-poon.jpg'),
  ('y2-por', 'ป๋อ', '2', '/landing/people/y2-por.jpg'),
  ('y2-pluem', 'ปลื้ม', '2', '/landing/people/y2-pluem.jpg'),
  ('y2-bank', 'แบงค์', '2', '/landing/people/y2-bank.jpg'),
  ('y2-boss', 'บอส', '2', '/landing/people/y2-boss.jpg'),
  ('y2-thee', 'ธีร์', '2', '/landing/people/y2-thee.jpg'),
  ('y2-toy', 'ทอย', '2', '/landing/people/y2-toy.jpg'),
  ('y2-zen', 'เซน', '2', '/landing/people/y2-zen.jpg'),
  ('y2-see', 'ซี', '2', '/landing/people/y2-see.jpg'),
  ('y2-chim', 'ชิม', '2', '/landing/people/y2-chim.jpg'),
  ('y2-khaokla', 'ข้าวกล้า', '2', '/landing/people/y2-khaokla.jpg'),
  ('y2-kafew', 'กาฟิว', '2', '/landing/people/y2-kafew.jpg'),
  ('y1-x', 'เอ็กซ์', '1', '/landing/people/y1-x.jpg'),
  ('y1-arm', 'อาร์ม', '1', '/landing/people/y1-arm.jpg'),
  ('y1-an-an', 'อันอัน', '1', '/landing/people/y1-an-an.jpg'),
  ('y1-yuki', 'ยูกิ', '1', '/landing/people/y1-yuki.jpg'),
  ('y1-ping', 'ปิง', '1', '/landing/people/y1-ping.jpg'),
  ('y1-guide', 'ไกด์', '1', '/landing/people/y1-guide.jpg'),
  ('y1-captain', 'กัปตัน', '1', '/landing/people/y1-captain.jpg'),
  ('y1-kan', 'กันต์', '1', '/landing/people/y1-kan.jpg'),
  ('y1-it', 'อิฐ', '1', '/landing/people/y1-it.jpg'),
  ('y1-ing', 'อิง', '1', '/landing/people/y1-ing.jpg'),
  ('y1-xiaoping', 'เสี่ยวผิง', '1', '/landing/people/y1-xiaoping.jpg'),
  ('y1-riri', 'ริรรี่', '1', '/landing/people/y1-riri.jpg'),
  ('y1-mint', 'มิ้นท์', '1', '/landing/people/y1-mint.jpg'),
  ('y1-mon', 'ม่อน', '1', '/landing/people/y1-mon.jpg'),
  ('y1-phum', 'ภูมิ', '1', '/landing/people/y1-phum.jpg'),
  ('y1-phak', 'ภาค', '1', '/landing/people/y1-phak.jpg'),
  ('y1-phrom', 'พร้อม', '1', '/landing/people/y1-phrom.jpg'),
  ('y1-pluem', 'ปลื้ม', '1', '/landing/people/y1-pluem.jpg'),
  ('y1-nannam', 'น่านน้ำ', '1', '/landing/people/y1-nannam.jpg'),
  ('alumni-oat', 'โอ๊ต', 'alumni', '/landing/people/alumni-oat.jpg'),
  ('alumni-song', 'สอง', 'alumni', '/landing/people/alumni-song.jpg'),
  ('alumni-view', 'วิว', 'alumni', '/landing/people/alumni-view.jpg'),
  ('alumni-bambi', 'แบมบี้', 'alumni', '/landing/people/alumni-bambi.jpg'),
  ('alumni-naning', 'นะนิ้ง', 'alumni', '/landing/people/alumni-naning.jpg'),
  ('alumni-tee', 'ตี้', 'alumni', '/landing/people/alumni-tee.jpg'),
  ('alumni-cartoon', 'การ์ตูน', 'alumni', '/landing/people/alumni-cartoon.jpg')
on conflict (slug) do nothing;
