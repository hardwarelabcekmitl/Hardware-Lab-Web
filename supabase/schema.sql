-- ร่างโครงฐานข้อมูลสำหรับ Supabase (Postgres) ยังไม่ได้รันกับโปรเจกต์จริง
-- สิทธิ์ (RLS) ด้านล่างเป็นค่าตั้งต้นแบบระวังไว้ก่อน ต้องปรับตามตารางบทบาทกับสิทธิ์ที่ Pentor จะเขียน
-- ชื่อและโครงตรงกับ lib/data.ts เพื่อให้ย้ายจากข้อมูลตัวอย่างได้ตรง ๆ

create type member_role as enum ('member', 'committee');
create type skill_kind as enum ('basic', 'track');

-- กลุ่มสายและสาย (lib/data.ts: TRACK_GROUPS)
create table track_groups (
  id   text primary key,
  name text not null,
  sort int  not null default 0
);
create table tracks (
  id       text primary key,              -- เช่น 'embedded'
  group_id text not null references track_groups (id),
  name     text not null,
  source   text,                          -- roadmap หรือแหล่งที่ใช้ดึงทักษะ
  sort     int  not null default 0
);

-- ทักษะ: พื้นฐาน (ทุกคน) หรือทักษะของสายใดสายหนึ่ง (lib/data.ts: SKILLS, TRACK_SKILLS)
create table skills (
  id       text primary key,
  name     text not null,
  kind     skill_kind not null,
  track_id text references tracks (id),   -- ว่างเมื่อ kind = 'basic'
  verify   text,                          -- วิธีตรวจว่าทำได้ (รอกรรมการเขียน)
  sort     int  not null default 0,
  check ((kind = 'basic' and track_id is null) or (kind = 'track' and track_id is not null))
);

-- สมาชิก หนึ่งแถวต่อหนึ่งบัญชีที่ล็อกอิน (lib/data.ts: MEMBERS)
create table profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nickname   text not null,
  year       text not null,               -- 'ปี 1' ถึง 'ปี 4' หรือ 'ศิษย์เก่า'
  track_id   text references tracks (id), -- ว่าง = ยังไม่แน่ใจ
  consult    text not null default '',    -- ถามได้เรื่อง
  role       member_role not null default 'member',
  created_at timestamptz not null default now()
);

-- ระดับทักษะของสมาชิก 0 ยังไม่เคยทำ, 1 กำลังเรียน, 2 ทำได้เอง, 3 สอนได้
create table member_skills (
  member_id  uuid not null references profiles (id) on delete cascade,
  skill_id   text not null references skills (id) on delete cascade,
  level      smallint not null default 0 check (level between 0 and 3),
  wants      boolean  not null default false, -- อยากเรียน
  updated_at timestamptz not null default now(),
  primary key (member_id, skill_id)
);

-- รอบสอน (lib/data.ts: SESSIONS)
create table sessions (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  skill_id   text references skills (id),
  teacher_id uuid not null references profiles (id),
  starts_at  timestamptz,                 -- ว่าง = ยังไม่กำหนดวัน
  place      text not null default 'ห้อง 503',
  seats      int  not null check (seats > 0),
  created_at timestamptz not null default now()
);
create table session_signups (
  session_id uuid not null references sessions (id) on delete cascade,
  member_id  uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

-- ผลงานของแล็บ
create table showcase_items (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  year        int,
  description text not null default '',
  image_path  text,                       -- ไฟล์ใน Supabase Storage
  is_public   boolean not null default false, -- เปิดให้คนนอกดูได้เมื่อเจ้าของยินยอมแล้วเท่านั้น
  created_at  timestamptz not null default now()
);
create table showcase_members (
  item_id   uuid not null references showcase_items (id) on delete cascade,
  member_id uuid not null references profiles (id) on delete cascade,
  primary key (item_id, member_id)
);

-- ── สิทธิ์ (ร่าง) ─────────────────────────────────────────
-- หลัก: คนที่ล็อกอินแล้วอ่านได้ทุกตาราง แก้ได้เฉพาะของตัวเอง กรรมการแก้ได้ทั้งหมด
alter table track_groups     enable row level security;
alter table tracks           enable row level security;
alter table skills           enable row level security;
alter table profiles         enable row level security;
alter table member_skills    enable row level security;
alter table sessions         enable row level security;
alter table session_signups  enable row level security;
alter table showcase_items   enable row level security;
alter table showcase_members enable row level security;

create function is_committee() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from profiles where id = auth.uid() and role = 'committee') $$;

create policy "read when signed in" on track_groups     for select to authenticated using (true);
create policy "read when signed in" on tracks           for select to authenticated using (true);
create policy "read when signed in" on skills           for select to authenticated using (true);
create policy "read when signed in" on profiles         for select to authenticated using (true);
create policy "read when signed in" on member_skills    for select to authenticated using (true);
create policy "read when signed in" on sessions         for select to authenticated using (true);
create policy "read when signed in" on session_signups  for select to authenticated using (true);
create policy "read when signed in" on showcase_items   for select to authenticated using (true);
create policy "read when signed in" on showcase_members for select to authenticated using (true);

create policy "edit own profile"  on profiles      for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = 'member');
create policy "edit own skills"   on member_skills for all    to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "join or leave"     on session_signups for all  to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

create policy "committee manages" on track_groups     for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on tracks           for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on skills           for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on profiles         for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on sessions         for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on showcase_items   for all to authenticated using (is_committee()) with check (is_committee());
create policy "committee manages" on showcase_members for all to authenticated using (is_committee()) with check (is_committee());

-- ยังไม่ได้ตัดสิน: ใครเปิดรอบสอนได้ (ตอนนี้ได้เฉพาะกรรมการ), หน้าสาธารณะของผลงาน, การรับสมาชิกใหม่
-- การจำกัดอีเมล @kmitl.ac.th ต้องตรวจฝั่งเซิร์ฟเวอร์ตอนล็อกอินด้วย อย่าพึ่งพารามิเตอร์ hd ของ Google อย่างเดียว
