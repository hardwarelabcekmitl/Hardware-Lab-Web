-- รายวิชา: เกรดของสมาชิก และความเห็นกับลิงก์แหล่งเรียนรู้
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
-- รายชื่อวิชามาจากเล่มหลักสูตร อยู่ในโค้ด (lib/courses.json) ไม่อยู่ในฐานข้อมูล

create or replace function public.my_student_id()
returns text language sql stable security definer set search_path = '' as $$
  select student_id from public.members where email = lower(auth.jwt() ->> 'email');
$$;

-- 1. เกรดรายวิชา: อ่านจาก transcript ในเครื่องของสมาชิก ไฟล์ไม่ถูกส่งขึ้นมา เก็บแค่รหัสวิชา ชื่อวิชา และเกรด
-- เห็นได้เฉพาะเจ้าของกับกรรมการ (Pentor ตัดสินใจ 24 พ.ย. 2569)
create table if not exists public.member_grades (
  student_id  text not null references public.members (student_id) on delete cascade,
  course_code text not null check (course_code ~ '^[0-9]{8}$'),
  grade       text not null check (grade in ('A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F', 'S', 'U', 'W', 'I', 'P')),
  -- ชื่อวิชาตามที่พิมพ์บน transcript (ภาษาอังกฤษ) ใช้แสดงวิชาที่ไม่อยู่ในเล่มหลักสูตรของภาค เช่น วิชาเลือกเสรี
  course_name text check (course_name is null or char_length(course_name) <= 120),
  updated_at  timestamptz not null default now(),
  primary key (student_id, course_code)
);
alter table public.member_grades enable row level security;

drop policy if exists "own or committee reads grades" on public.member_grades;
create policy "own or committee reads grades" on public.member_grades
  for select to authenticated using (student_id = public.my_student_id() or public.is_committee());
drop policy if exists "member adds own grades" on public.member_grades;
create policy "member adds own grades" on public.member_grades
  for insert to authenticated with check (student_id = public.my_student_id());
drop policy if exists "member edits own grades" on public.member_grades;
create policy "member edits own grades" on public.member_grades
  for update to authenticated using (student_id = public.my_student_id()) with check (student_id = public.my_student_id());
drop policy if exists "member deletes own grades" on public.member_grades;
create policy "member deletes own grades" on public.member_grades
  for delete to authenticated using (student_id = public.my_student_id());
revoke all on public.member_grades from anon;
grant select, insert, update, delete on public.member_grades to authenticated;

-- 2. กระทู้คุยของแต่ละเรื่อง (รายวิชา ทักษะพื้นฐาน ทักษะในแผนที่ของสาย) หน้าตาแบบห้องแชตใน Discord
-- target เช่น 'course:01076049', 'basic:solder', 'track:embedded:gpio'
-- ข้อความที่ไม่มี parent_id คือโพสต์ ข้อความที่มี parent_id คือคำตอบในเธรดของโพสต์นั้น (ลึกชั้นเดียว)
-- ลิงก์อยู่ในเนื้อข้อความ หน้าเว็บดึงออกมาแสดงเอง ไม่รับไฟล์ จึงไม่กินพื้นที่ (Pentor ตัดสินใจ 24 พ.ย. 2569)
-- สมาชิกเห็นและเขียนได้ทุกคน แสดงชื่อเล่นของคนเขียน ลบได้เฉพาะของตัวเอง กรรมการลบได้ทุกอัน
-- ลบโพสต์แล้วคำตอบในเธรดหายไปด้วย
create table if not exists public.notes (
  id          bigint generated always as identity primary key,
  target      text not null check (char_length(target) between 3 and 80),
  parent_id   bigint references public.notes (id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  author      uuid not null default auth.uid(),
  author_slug text,
  author_nick text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists notes_target_idx on public.notes (target, created_at);
create index if not exists notes_parent_idx on public.notes (parent_id);

-- ชื่อคนเขียนมาจากตาราง members เสมอ คนเขียนแก้เองไม่ได้
-- คำตอบต้องอยู่เรื่องเดียวกับโพสต์ และตอบได้แค่โพสต์ ไม่ตอบคำตอบซ้อนอีกชั้น
create or replace function public.notes_set_author()
returns trigger language plpgsql security definer set search_path = '' as $$
declare p record;
begin
  new.author := auth.uid();
  select m.nickname, m.person_slug into new.author_nick, new.author_slug
    from public.members m where m.email = lower(auth.jwt() ->> 'email');
  new.author_nick := coalesce(new.author_nick, '');
  new.created_at := now();
  if new.parent_id is not null then
    select target, parent_id into p from public.notes where id = new.parent_id;
    if not found or p.target <> new.target or p.parent_id is not null then
      raise exception 'ตอบได้เฉพาะโพสต์ในเรื่องเดียวกัน';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists notes_set_author on public.notes;
create trigger notes_set_author before insert on public.notes for each row execute function public.notes_set_author();

alter table public.notes enable row level security;
drop policy if exists "members read notes" on public.notes;
create policy "members read notes" on public.notes for select to authenticated using (public.is_member());
drop policy if exists "members add notes" on public.notes;
create policy "members add notes" on public.notes for insert to authenticated with check (public.is_member());
drop policy if exists "author or committee deletes notes" on public.notes;
create policy "author or committee deletes notes" on public.notes
  for delete to authenticated using (author = auth.uid() or public.is_committee());
revoke all on public.notes from anon;
grant select, insert, delete on public.notes to authenticated;
