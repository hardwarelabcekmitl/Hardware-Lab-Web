-- โพสต์ของกรรมการ: ตาราง activities เก็บโพสต์ทุกชนิด กิจกรรม ผลงาน และรางวัล (รางวัลขึ้น Hall of Fame)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor ของ Supabase แล้วกด Run รันซ้ำได้

-- 1. ชนิดของโพสต์ และช่องเฉพาะของรางวัล
alter table public.activities add column if not exists kind text not null default 'activity';
alter table public.activities drop constraint if exists activities_kind_check;
alter table public.activities add constraint activities_kind_check check (kind in ('activity', 'work', 'award'));
alter table public.activities add column if not exists event text;               -- รางวัล: ชื่อรายการแข่งขัน
alter table public.activities add column if not exists created_by text;          -- อีเมลของกรรมการที่สร้าง
alter table public.activities add column if not exists updated_at timestamptz not null default now();

-- 2. สิทธิ์ของกรรมการ: อ่านทุกโพสต์ (รวมที่ซ่อนอยู่) เพิ่ม และแก้ได้
-- ไม่มีสิทธิ์ลบผ่านเว็บ โพสต์ที่ไม่ต้องการให้ซ่อนแทน (is_public = false) ลบจริงได้ที่ Table Editor
drop policy if exists "committee reads all activities" on public.activities;
create policy "committee reads all activities" on public.activities
  for select to authenticated using (public.is_committee());

drop policy if exists "committee adds activities" on public.activities;
create policy "committee adds activities" on public.activities
  for insert to authenticated with check (public.is_committee());

drop policy if exists "committee edits activities" on public.activities;
create policy "committee edits activities" on public.activities
  for update to authenticated using (public.is_committee()) with check (public.is_committee());

grant insert, update on public.activities to authenticated;
