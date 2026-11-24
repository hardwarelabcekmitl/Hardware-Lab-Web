-- รายการทักษะที่แก้จากหน้าเว็บได้ หัวหน้าสาย ประวัติระดับทักษะ ทักษะที่รับรองบนหน้าสาธารณะ ปฏิทิน และงานของแล็บ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0011 ก่อน
-- Pentor สั่ง 25 พ.ย. 2569

-- ───────────────────────────────────────────────────────────
-- 1. หัวหน้าสาย: สมาชิกที่ตรวจผลงานและแก้แผนที่ของสายที่ตัวเองดูแลได้ กรรมการเป็นคนแต่งตั้ง
-- ───────────────────────────────────────────────────────────
alter table public.members add column if not exists lead_tracks text[] not null default '{}';

create or replace function public.my_lead_tracks()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce((select lead_tracks from public.members where email = lower(auth.jwt() ->> 'email')), '{}');
$$;

-- ใครเป็นหัวหน้าสายไหน สมาชิกทุกคนดูได้ (ตาราง members เองอ่านได้เฉพาะแถวตัวเอง)
create or replace function public.track_leads()
returns table (track text, person_slug text) language sql stable security definer set search_path = '' as $$
  select t, m.person_slug
    from public.members m, unnest(m.lead_tracks) as t
   where m.person_slug is not null and public.is_member();
$$;
revoke all on function public.track_leads() from public, anon;
grant execute on function public.track_leads() to authenticated;

create or replace function public.admin_set_leads(p_student_id text, p_tracks text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  if exists (select 1 from unnest(coalesce(p_tracks, '{}')) t where t !~ '^[a-z0-9-]{1,40}$') then
    raise exception 'รหัสสายไม่ถูกต้อง';
  end if;
  update public.members set lead_tracks = coalesce(p_tracks, '{}') where student_id = p_student_id;
  if not found then raise exception 'ไม่เจอสมาชิกคนนี้'; end if;
end;
$$;
revoke all on function public.admin_set_leads(text, text[]) from public, anon;
grant execute on function public.admin_set_leads(text, text[]) to authenticated;

-- ตรวจผลงานเรื่องนี้ได้ไหม: กรรมการตรวจได้ทุกเรื่อง หัวหน้าสายตรวจได้เฉพาะหัวข้อในสายของตัวเอง
create or replace function public.can_review(p_target text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee()
      or (p_target like 'track:%' and split_part(p_target, ':', 2) = any (public.my_lead_tracks()));
$$;

drop policy if exists "read evidence" on public.skill_evidence;
create policy "read evidence" on public.skill_evidence for select to authenticated
  using (
    person_slug = public.my_person_slug()
    or public.can_review(target)
    or (status = 'approved' and public.is_member())
  );

-- ───────────────────────────────────────────────────────────
-- 2. ประวัติระดับทักษะ: ทุกครั้งที่ระดับของทักษะหนึ่งเปลี่ยน เก็บหนึ่งแถว ใช้ทำกราฟตามเวลา
--    source: self = เจ้าตัวแก้เอง, session = เช็กชื่อรอบสอน, review = ผลงานผ่านการตรวจ, start = ค่าตั้งต้นตอนเริ่มเก็บ
-- ───────────────────────────────────────────────────────────
create table if not exists public.skill_log (
  id          bigint generated always as identity primary key,
  person_slug text not null references public.people (slug) on update cascade on delete cascade,
  skill       text not null,
  level       int not null check (level between 0 and 3),
  prev        int not null default 0 check (prev between 0 and 3),
  source      text not null default 'self' check (source in ('self', 'session', 'review', 'start')),
  created_at  timestamptz not null default now()
);
create index if not exists skill_log_time_idx on public.skill_log (created_at);
alter table public.skill_log enable row level security;
drop policy if exists "members read skill log" on public.skill_log;
create policy "members read skill log" on public.skill_log for select to authenticated using (public.is_member());
revoke all on public.skill_log from anon;
grant select on public.skill_log to authenticated;

create or replace function public.member_skills_log()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; k text; a int; b int; src text;
begin
  if tg_op = 'INSERT' then o := '{}'::jsonb; else o := coalesce(old.skills, '{}'::jsonb); end if;
  n := coalesce(new.skills, '{}'::jsonb);
  src := coalesce(nullif(current_setting('hwlab.skill_source', true), ''), 'self');
  if src not in ('self', 'session', 'review') then src := 'self'; end if;
  for k in select distinct x from (select jsonb_object_keys(o) as x union select jsonb_object_keys(n)) keys loop
    a := least(3, greatest(0, coalesce(nullif(o ->> k, '')::int, 0)));
    b := least(3, greatest(0, coalesce(nullif(n ->> k, '')::int, 0)));
    if a <> b then
      insert into public.skill_log (person_slug, skill, level, prev, source) values (new.person_slug, k, b, a, src);
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists member_skills_log on public.member_skills;
create trigger member_skills_log after insert or update of skills on public.member_skills
  for each row execute function public.member_skills_log();

-- ค่าตั้งต้น: ระดับที่มีอยู่ตอนเริ่มเก็บประวัติ ใส่ครั้งเดียวตอนตารางยังว่าง
insert into public.skill_log (person_slug, skill, level, prev, source, created_at)
select s.person_slug, e.key, least(3, greatest(1, e.value::int)), 0, 'start', s.updated_at
  from public.member_skills s, jsonb_each_text(s.skills) e
 where e.value ~ '^[1-3]$' and not exists (select 1 from public.skill_log);

-- เช็กชื่อรอบสอน (เดิมใน 0009) เพิ่มการบอกที่มาให้ประวัติ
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
    perform set_config('hwlab.skill_source', 'session', true);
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

-- ตรวจผลงาน (เดิมใน 0010) ให้หัวหน้าสายตรวจหัวข้อในสายของตัวเองได้ และบอกที่มาให้ประวัติ
create or replace function public.review_evidence(p_id bigint, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare e record; skill text;
begin
  select * into e from public.skill_evidence where id = p_id for update;
  if not found then raise exception 'ไม่เจอผลงานนี้'; end if;
  if not public.can_review(e.target) then raise exception 'ตรวจได้เฉพาะกรรมการ หรือหัวหน้าสายของหัวข้อนี้'; end if;
  if e.person_slug = public.my_person_slug() then raise exception 'ตรวจผลงานของตัวเองไม่ได้ ให้คนอื่นตรวจ'; end if;

  update public.skill_evidence
     set status = case when p_approve then 'approved' else 'rejected' end,
         review_note = left(coalesce(p_note, ''), 600),
         reviewer_slug = public.my_person_slug(),
         reviewed_at = now()
   where id = p_id;

  if p_approve and e.target like 'skill:%' then
    skill := substring(e.target from 7);
    perform set_config('hwlab.skill_source', 'review', true);
    insert into public.member_skills (person_slug, skills) values (e.person_slug, jsonb_build_object(skill, e.level))
    on conflict (person_slug) do update
      set skills = case
        when coalesce((public.member_skills.skills ->> skill)::int, 0) >= e.level then public.member_skills.skills
        else public.member_skills.skills || jsonb_build_object(skill, e.level)
      end,
      updated_at = now();
  end if;
end;
$$;

-- ───────────────────────────────────────────────────────────
-- 3. รายการที่แก้จากหน้าเว็บได้: ทักษะ แนวทางรายปี และแผนที่ของแต่ละสาย
--    ค่าตั้งต้นอยู่ในโค้ด (lib/data.ts, lib/year-guide.ts, lib/roadmaps.ts) แถวในตารางนี้คือค่าที่แก้ทับ ลบแถว = กลับไปใช้ค่าตั้งต้น
--    key: 'skills', 'years', 'map:<รหัสสาย>'
-- ───────────────────────────────────────────────────────────
create table if not exists public.lab_config (
  key        text primary key check (key ~ '^(skills|years|map:[a-z0-9-]{1,40})$'),
  value      jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

create or replace function public.can_edit_config(p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee()
      or (p_key like 'map:%' and substring(p_key from 5) = any (public.my_lead_tracks()));
$$;

create or replace function public.lab_config_stamp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_by := public.my_person_slug();
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists lab_config_stamp on public.lab_config;
create trigger lab_config_stamp before insert or update on public.lab_config
  for each row execute function public.lab_config_stamp();

alter table public.lab_config enable row level security;
-- ชื่อทักษะไม่ใช่ข้อมูลส่วนตัว และหน้าโปรไฟล์สาธารณะต้องใช้ จึงเปิดให้อ่านได้ทุกคน
drop policy if exists "anyone reads lab config" on public.lab_config;
create policy "anyone reads lab config" on public.lab_config for select to anon, authenticated using (true);
drop policy if exists "editors add lab config" on public.lab_config;
create policy "editors add lab config" on public.lab_config for insert to authenticated with check (public.can_edit_config(key));
drop policy if exists "editors change lab config" on public.lab_config;
create policy "editors change lab config" on public.lab_config for update to authenticated
  using (public.can_edit_config(key)) with check (public.can_edit_config(key));
drop policy if exists "editors reset lab config" on public.lab_config;
create policy "editors reset lab config" on public.lab_config for delete to authenticated using (public.can_edit_config(key));
grant select on public.lab_config to anon, authenticated;
grant insert, update, delete on public.lab_config to authenticated;

-- ───────────────────────────────────────────────────────────
-- 4. ทักษะที่กรรมการรับรอง บนหน้าโปรไฟล์สาธารณะ: แสดงแค่ชื่อเรื่องกับระดับ ไม่มีลิงก์ผลงานหรือความเห็น
--    เจ้าของปิดได้เองในหน้าแก้โปรไฟล์
-- ───────────────────────────────────────────────────────────
alter table public.profiles add column if not exists show_certified boolean not null default true;

create or replace function public.certified_skills()
returns table (person_slug text, target text, level int) language sql stable security definer set search_path = '' as $$
  select e.person_slug, e.target, max(e.level)::int
    from public.skill_evidence e
    join public.people p on p.slug = e.person_slug and p.is_public and p.left_at is null
    left join public.profiles f on f.person_slug = e.person_slug
   where e.status = 'approved' and coalesce(f.show_certified, true)
   group by e.person_slug, e.target;
$$;
grant execute on function public.certified_skills() to anon, authenticated;

-- ───────────────────────────────────────────────────────────
-- 5. ปฏิทินแล็บ: กิจกรรม กำหนดส่ง ประชุม วันปิดแล็บ กรรมการเป็นคนเพิ่ม สมาชิกทุกคนเห็น
--    รอบสอนและกำหนดส่งของงานไม่ได้เก็บที่นี่ หน้าปฏิทินดึงมารวมเอง
-- ───────────────────────────────────────────────────────────
create table if not exists public.events (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 2 and 100),
  kind       text not null default 'activity' check (kind in ('activity', 'deadline', 'meeting', 'closed', 'other')),
  starts_at  timestamptz not null,
  ends_at    timestamptz,
  all_day    boolean not null default false,
  place      text not null default '' check (char_length(place) <= 120),
  detail     text not null default '' check (char_length(detail) <= 1500),
  created_by text references public.people (slug) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index if not exists events_starts_idx on public.events (starts_at);
alter table public.events enable row level security;
drop policy if exists "members read events" on public.events;
create policy "members read events" on public.events for select to authenticated using (public.is_member());
drop policy if exists "committee adds events" on public.events;
create policy "committee adds events" on public.events for insert to authenticated with check (public.is_committee());
drop policy if exists "committee edits events" on public.events;
create policy "committee edits events" on public.events for update to authenticated
  using (public.is_committee()) with check (public.is_committee());
drop policy if exists "committee deletes events" on public.events;
create policy "committee deletes events" on public.events for delete to authenticated using (public.is_committee());
revoke all on public.events from anon;
grant select, insert, update, delete on public.events to authenticated;

-- ───────────────────────────────────────────────────────────
-- 6. งานของแล็บ: งานที่รับทำ งานแข่ง กิจกรรม และงานภายใน
--    สมาชิกคนไหนก็เสนองานได้ (ตัวเองเป็นหัวหน้างาน) หัวหน้างานกับกรรมการแก้ได้ ทุกคนเข้าร่วมและออกเองได้
--    ห้องคุยของงานใช้ตาราง notes ที่ target = 'project:<id>'
-- ───────────────────────────────────────────────────────────
create table if not exists public.projects (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 3 and 100),
  kind       text not null default 'internal' check (kind in ('client', 'competition', 'activity', 'internal')),
  status     text not null default 'idea' check (status in ('idea', 'doing', 'done', 'dropped')),
  summary    text not null default '' check (char_length(summary) <= 300),
  detail     text not null default '' check (char_length(detail) <= 3000),
  partner    text not null default '' check (char_length(partner) <= 120),   -- ทำให้ใคร หรือจัดโดยใคร
  lead_slug  text not null references public.people (slug) on update cascade,
  due        date,
  links      jsonb not null default '[]' check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 8),  -- [{ label, url }]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.project_people (
  project_id  bigint not null references public.projects (id) on delete cascade,
  person_slug text not null references public.people (slug) on update cascade on delete cascade,
  role        text not null default '' check (char_length(role) <= 40),
  joined_at   timestamptz not null default now(),
  primary key (project_id, person_slug)
);

create or replace function public.can_manage_project(p_id bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee()
      or exists (select 1 from public.projects where id = p_id and lead_slug = public.my_person_slug());
$$;

alter table public.projects enable row level security;
alter table public.project_people enable row level security;

drop policy if exists "members read projects" on public.projects;
create policy "members read projects" on public.projects for select to authenticated using (public.is_member());
drop policy if exists "member proposes project" on public.projects;
create policy "member proposes project" on public.projects for insert to authenticated
  with check (lead_slug = public.my_person_slug() or public.is_committee());
drop policy if exists "lead edits project" on public.projects;
create policy "lead edits project" on public.projects for update to authenticated
  using (lead_slug = public.my_person_slug() or public.is_committee())
  with check (public.is_member());
drop policy if exists "lead deletes project" on public.projects;
create policy "lead deletes project" on public.projects for delete to authenticated
  using (lead_slug = public.my_person_slug() or public.is_committee());

drop policy if exists "members read project people" on public.project_people;
create policy "members read project people" on public.project_people for select to authenticated using (public.is_member());
drop policy if exists "join or add to project" on public.project_people;
create policy "join or add to project" on public.project_people for insert to authenticated
  with check (person_slug = public.my_person_slug() or public.can_manage_project(project_id));
drop policy if exists "set role in project" on public.project_people;
create policy "set role in project" on public.project_people for update to authenticated
  using (person_slug = public.my_person_slug() or public.can_manage_project(project_id))
  with check (person_slug = public.my_person_slug() or public.can_manage_project(project_id));
drop policy if exists "leave or remove from project" on public.project_people;
create policy "leave or remove from project" on public.project_people for delete to authenticated
  using (person_slug = public.my_person_slug() or public.can_manage_project(project_id));

revoke all on public.projects, public.project_people from anon;
grant select, insert, update, delete on public.projects, public.project_people to authenticated;

-- ลบงานแล้ว ลบห้องคุยของงานนั้นด้วย
create or replace function public.projects_cleanup()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notes where target = 'project:' || old.id;
  return old;
end;
$$;
drop trigger if exists projects_cleanup on public.projects;
create trigger projects_cleanup after delete on public.projects for each row execute function public.projects_cleanup();
