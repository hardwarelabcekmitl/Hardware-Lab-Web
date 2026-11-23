-- ทักษะของสมาชิกแต่ละคน: ระดับของแต่ละทักษะ และเรื่องที่อยากเรียน
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
--
-- สมาชิกที่ล็อกอินแล้วอ่านของทุกคนได้ (ใช้หาว่าใครสอนอะไรได้) แต่แก้ได้เฉพาะของตัวเอง คนนอกอ่านไม่ได้
-- รหัสทักษะ (key ใน skills และค่าใน want) ตรงกับ SKILLS ใน lib/data.ts ซึ่งยังเป็นรายการร่าง
-- เมื่อรายการพื้นฐานจริงมาแทน รหัสที่ไม่มีแล้วจะถูกข้ามตอนแสดงผล

-- สองฟังก์ชันนี้อ่านตาราง members แทนผู้ใช้ เพราะสมาชิกทั่วไปอ่านได้เฉพาะแถวของตัวเอง
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where email = lower(auth.jwt() ->> 'email'));
$$;

create or replace function public.my_person_slug()
returns text language sql stable security definer set search_path = '' as $$
  select person_slug from public.members where email = lower(auth.jwt() ->> 'email');
$$;

create table if not exists public.member_skills (
  person_slug text primary key references public.people (slug) on update cascade on delete cascade,
  skills      jsonb not null default '{}',   -- { "รหัสทักษะ": ระดับ 1 ถึง 3 }  1 กำลังเรียน, 2 ทำได้เอง, 3 สอนได้
  want        text[] not null default '{}',  -- รหัสทักษะที่อยากเรียน
  track       text,                          -- สายที่สนใจ (ยังไม่มีหน้าจอให้เลือก)
  consult     text not null default '',      -- ถามได้เรื่อง (ยังไม่มีหน้าจอให้กรอก)
  updated_at  timestamptz not null default now()
);

alter table public.member_skills enable row level security;

drop policy if exists "members read skills" on public.member_skills;
create policy "members read skills" on public.member_skills
  for select to authenticated using (public.is_member());

drop policy if exists "member adds own skills" on public.member_skills;
create policy "member adds own skills" on public.member_skills
  for insert to authenticated with check (person_slug = public.my_person_slug());

drop policy if exists "member edits own skills" on public.member_skills;
create policy "member edits own skills" on public.member_skills
  for update to authenticated
  using (person_slug = public.my_person_slug()) with check (person_slug = public.my_person_slug());

revoke all on public.member_skills from anon;
grant select, insert, update on public.member_skills to authenticated;
