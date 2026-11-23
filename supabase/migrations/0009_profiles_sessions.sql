-- โปรไฟล์แบบ CV ของสมาชิก รูปโปรไฟล์ที่อัปโหลดเอง และรอบสอน
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0008 ก่อน
-- Pentor ขอ 24 พ.ย. 2569: โปรไฟล์ใส่ social ช่องทางติดต่อ ความถนัด ผลงาน แล้วแสดงในหน้าสาธารณะเหมือน CV

-- 1. โปรไฟล์: ข้อมูลที่เจ้าของเขียนเอง ทุกคนเห็นในหน้าสาธารณะ /people/<slug>
--    แยกจากตาราง people (ชื่อเล่น ชั้นปี แล็บ) ซึ่งกรรมการเป็นคนดูแล สมาชิกจึงแก้ชื่อหรือชั้นปีตัวเองไม่ได้
create table if not exists public.profiles (
  person_slug text primary key references public.people (slug) on update cascade on delete cascade,
  photo       text check (photo is null or photo ~ '^https://'),           -- รูปที่อัปโหลดเอง ถ้าไม่มีใช้รูปเดิมใน people
  headline    text not null default '' check (char_length(headline) <= 80), -- เช่น "Embedded และ PCB"
  about       text not null default '' check (char_length(about) <= 800),
  specialties text[] not null default '{}' check (cardinality(specialties) <= 10),
  links       jsonb not null default '{}' check (jsonb_typeof(links) = 'object'),  -- { github, linkedin, instagram, facebook, website, email, line }
  works       jsonb not null default '[]' check (jsonb_typeof(works) = 'array' and jsonb_array_length(works) <= 10), -- [{ title, detail, url, year }]
  updated_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "anyone reads public profiles" on public.profiles;
create policy "anyone reads public profiles" on public.profiles
  for select to anon, authenticated
  using (exists (select 1 from public.people p where p.slug = person_slug and p.is_public));

drop policy if exists "member adds own profile" on public.profiles;
create policy "member adds own profile" on public.profiles
  for insert to authenticated with check (person_slug = public.my_person_slug() or public.is_committee());

drop policy if exists "member edits own profile" on public.profiles;
create policy "member edits own profile" on public.profiles
  for update to authenticated
  using (person_slug = public.my_person_slug() or public.is_committee())
  with check (person_slug = public.my_person_slug() or public.is_committee());

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

-- 2. รูปโปรไฟล์ใน bucket media ที่ people/<slug>/ สมาชิกอัปโหลด อ่าน และลบได้เฉพาะโฟลเดอร์ของตัวเอง
drop policy if exists "member uploads own photo" on storage.objects;
create policy "member uploads own photo" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'people' and (storage.foldername(name))[2] = public.my_person_slug());

drop policy if exists "member reads own photo rows" on storage.objects;
create policy "member reads own photo rows" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'people' and (storage.foldername(name))[2] = public.my_person_slug());

drop policy if exists "member deletes own photo" on storage.objects;
create policy "member deletes own photo" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'people' and (storage.foldername(name))[2] = public.my_person_slug());

-- 3. รอบสอน: สมาชิกคนไหนก็เปิดรอบได้ (ตัวเองเป็นคนสอน) กรรมการเปิดแทนคนอื่นได้
--    topic ผูกกับทักษะ ('skill:<รหัส>') หรือวิชา ('course:<รหัส>') หรือว่างถ้าเป็นเรื่องอื่น
create table if not exists public.sessions (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 3 and 100),
  topic      text check (topic is null or topic ~ '^(skill:[a-z0-9-]{1,40}|course:[0-9]{8})$'),
  detail     text not null default '' check (char_length(detail) <= 1500),
  starts_at  timestamptz not null,
  minutes    int not null default 120 check (minutes between 15 and 600),
  place      text not null default '' check (char_length(place) <= 120),
  seats      int not null default 10 check (seats between 1 and 100),
  host_slug  text not null references public.people (slug) on update cascade,
  status     text not null default 'open' check (status in ('open', 'cancelled')),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists sessions_starts_idx on public.sessions (starts_at);

create table if not exists public.session_people (
  session_id  bigint not null references public.sessions (id) on delete cascade,
  person_slug text not null references public.people (slug) on update cascade on delete cascade,
  attended    boolean not null default false,
  joined_at   timestamptz not null default now(),
  primary key (session_id, person_slug)
);

alter table public.sessions enable row level security;
alter table public.session_people enable row level security;

drop policy if exists "members read sessions" on public.sessions;
create policy "members read sessions" on public.sessions for select to authenticated using (public.is_member());
drop policy if exists "member opens session" on public.sessions;
create policy "member opens session" on public.sessions
  for insert to authenticated with check (host_slug = public.my_person_slug() or public.is_committee());
drop policy if exists "host edits session" on public.sessions;
create policy "host edits session" on public.sessions
  for update to authenticated
  using (host_slug = public.my_person_slug() or public.is_committee())
  with check (host_slug = public.my_person_slug() or public.is_committee());
drop policy if exists "host deletes session" on public.sessions;
create policy "host deletes session" on public.sessions
  for delete to authenticated using (host_slug = public.my_person_slug() or public.is_committee());

drop policy if exists "members read session people" on public.session_people;
create policy "members read session people" on public.session_people for select to authenticated using (public.is_member());
drop policy if exists "member joins session" on public.session_people;
create policy "member joins session" on public.session_people
  for insert to authenticated with check (person_slug = public.my_person_slug() and attended = false);
drop policy if exists "member leaves session" on public.session_people;
create policy "member leaves session" on public.session_people
  for delete to authenticated using (person_slug = public.my_person_slug() and attended = false);

revoke all on public.sessions, public.session_people from anon;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, delete on public.session_people to authenticated;

-- ลงชื่อได้เฉพาะรอบที่ยังเปิด ยังไม่เริ่ม ที่นั่งยังไม่เต็ม และไม่ใช่คนสอนเอง
-- ล็อกแถวของรอบไว้ก่อนนับ สองคนกดพร้อมกันจึงไม่เกินที่นั่ง
create or replace function public.session_people_check()
returns trigger language plpgsql security definer set search_path = '' as $$
declare s record; n int;
begin
  select * into s from public.sessions where id = new.session_id for update;
  if not found or s.status <> 'open' then raise exception 'รอบนี้ปิดแล้ว'; end if;
  if s.starts_at <= now() then raise exception 'รอบนี้เริ่มไปแล้ว'; end if;
  if s.host_slug = new.person_slug then raise exception 'คนสอนไม่ต้องลงชื่อรอบของตัวเอง'; end if;
  select count(*) into n from public.session_people where session_id = new.session_id;
  if n >= s.seats then raise exception 'ที่นั่งเต็มแล้ว'; end if;
  new.attended := false;
  new.joined_at := now();
  return new;
end;
$$;
drop trigger if exists session_people_check on public.session_people;
create trigger session_people_check before insert on public.session_people for each row execute function public.session_people_check();

-- เช็กชื่อหลังรอบเริ่ม ทำได้เฉพาะคนสอนหรือกรรมการ
-- คนที่มาจริงในรอบที่ผูกกับทักษะ จะถูกขยับระดับทักษะนั้นเป็นอย่างน้อย "กำลังเรียน" ให้เอง
create or replace function public.mark_attendance(p_session bigint, p_person text, p_attended boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare s record; skill text;
begin
  select * into s from public.sessions where id = p_session;
  if not found then raise exception 'ไม่เจอรอบนี้'; end if;
  if not (s.host_slug = public.my_person_slug() or public.is_committee()) then
    raise exception 'เช็กชื่อได้เฉพาะคนสอนหรือกรรมการ';
  end if;
  if s.starts_at > now() then raise exception 'เช็กชื่อได้หลังรอบเริ่ม'; end if;
  update public.session_people set attended = p_attended where session_id = p_session and person_slug = p_person;
  if not found then raise exception 'คนนี้ไม่ได้ลงชื่อรอบนี้'; end if;

  if p_attended and s.topic like 'skill:%' then
    skill := substring(s.topic from 7);
    insert into public.member_skills (person_slug, skills) values (p_person, jsonb_build_object(skill, 1))
    on conflict (person_slug) do update
      set skills = case
        when coalesce((public.member_skills.skills ->> skill)::int, 0) >= 1 then public.member_skills.skills
        else public.member_skills.skills || jsonb_build_object(skill, 1)
      end,
      updated_at = now();
  end if;
end;
$$;
revoke all on function public.mark_attendance(bigint, text, boolean) from public, anon;
grant execute on function public.mark_attendance(bigint, text, boolean) to authenticated;
