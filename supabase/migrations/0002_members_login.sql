-- ระบบล็อกอินของสมาชิก และแก้กลุ่ม 6D+ จาก "ศิษย์เก่า" เป็น "ป.โท"
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor ของ Supabase แล้วกด Run รันซ้ำได้
-- จากนั้นรันไฟล์ข้อมูลสมาชิก (มีรหัสนักศึกษา จึงไม่อยู่ใน repo) ตามที่ docs/go-live.md บอก

-- 1. กลุ่ม 6D+ คือนักศึกษา ป.โท เปลี่ยนค่า year จาก 'alumni' เป็น 'grad' และเปลี่ยน slug กับทางของรูปให้ตรงกัน
alter table public.people drop constraint if exists people_year_check;
update public.people
   set year  = 'grad',
       slug  = 'grad-' || substr(slug, length('alumni-') + 1),
       photo = replace(photo, '/alumni-', '/grad-')
 where year = 'alumni';
alter table public.people add constraint people_year_check check (year in ('1', '2', '3', '4', 'grad'));

-- 2. รายชื่อสมาชิกที่ล็อกอินได้ หนึ่งแถวต่อหนึ่งคน ตารางนี้ไม่เปิดให้คนนอกอ่าน
create table if not exists public.members (
  student_id  text primary key check (student_id ~ '^[0-9]{8}$'),
  email       text not null unique check (email = lower(email) and email like '%@kmitl.ac.th'),
  nickname    text not null,
  year        text not null check (year in ('1', '2', '3', '4', 'grad')),
  person_slug text unique references public.people (slug) on update cascade on delete set null,  -- การ์ดในหน้าสาธารณะ ถ้ามี
  role        text not null default 'member' check (role in ('member', 'committee')),
  created_at  timestamptz not null default now()
);

alter table public.members enable row level security;

-- กรรมการหรือไม่ ดูจากอีเมลของคนที่ล็อกอินอยู่ ใช้ในกฎสิทธิ์ของตารางต่าง ๆ
create or replace function public.is_committee()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members
     where email = lower(auth.jwt() ->> 'email') and role = 'committee'
  );
$$;

-- สมาชิกอ่านได้เฉพาะแถวของตัวเอง กรรมการอ่านได้ทุกแถว ยังไม่มีใครเขียนผ่านเว็บได้
drop policy if exists "read own member row" on public.members;
create policy "read own member row" on public.members
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.is_committee());

revoke all on public.members from anon;
grant select on public.members to authenticated;
