-- อีเวนต์ที่แล็บเปิดรับสมัคร (หน้าสาธารณะ /events) พร้อมฟอร์มสมัครที่กรรมการสร้างเอง
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
--
-- open_events      อีเวนต์หนึ่งรายการ: รูปปก รายละเอียด รูปเพิ่ม ลิงก์ และช่องในฟอร์ม (fields)
-- event_responses  ใบสมัครหนึ่งใบ คำตอบเก็บเป็น jsonb แยกตาม id ของช่อง
-- bucket applications  รูปและไฟล์ที่ผู้สมัครแนบ ไม่เปิดสาธารณะ กรรมการเปิดดูผ่านลิงก์ชั่วคราว
--
-- ผู้สมัครไม่ต้องเข้าสู่ระบบ (ผู้ใช้เลือก 16 ธ.ค. 2569) จึงส่งใบสมัครผ่านฟังก์ชัน submit_event_response เท่านั้น
-- ฟังก์ชันตรวจทุกช่องซ้ำ เพราะใครก็เรียกฟังก์ชันนี้ตรงได้โดยไม่ผ่านหน้าเว็บ

-- ───────────────────────────────────────────────────────────
-- 1. ตาราง
-- ───────────────────────────────────────────────────────────
create table if not exists public.open_events (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,60}$'),
  title      text not null check (char_length(title) between 1 and 120),
  tag        text not null default 'อีเวนต์' check (char_length(tag) <= 40),
  detail     text check (char_length(detail) <= 6000),
  cover      text,                                    -- URL ใน bucket media
  gallery    text[] not null default '{}',
  links      jsonb not null default '[]',             -- [{label, url}]
  fields     jsonb not null default '[]',             -- [{id, type, label, column, required, options}]
  closes_at  timestamptz,                             -- ว่าง = ไม่มีวันปิด
  accepting  boolean not null default true,           -- กรรมการปิดรับได้ทันที
  is_public  boolean not null default false,          -- false = ร่าง คนนอกไม่เห็น
  created_by bigint references public.people (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint open_events_links_array  check (jsonb_typeof(links) = 'array'),
  constraint open_events_fields_array check (jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) <= 40)
);

create table if not exists public.event_responses (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.open_events (id) on delete cascade,
  answers    jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists event_responses_event_idx on public.event_responses (event_id, created_at);

alter table public.open_events enable row level security;
alter table public.event_responses enable row level security;

-- คนนอกเห็นเฉพาะอีเวนต์ที่เผยแพร่แล้ว กรรมการเห็นและแก้ได้ทุกรายการ
drop policy if exists "read public open events" on public.open_events;
create policy "read public open events" on public.open_events
  for select to anon, authenticated using (is_public or public.is_committee());
drop policy if exists "committee writes open events" on public.open_events;
create policy "committee writes open events" on public.open_events
  for all to authenticated using (public.is_committee()) with check (public.is_committee());

-- ใบสมัคร: กรรมการอ่านและลบได้ ไม่มีใครเพิ่มตรงได้ ต้องผ่าน submit_event_response
drop policy if exists "committee reads responses" on public.event_responses;
create policy "committee reads responses" on public.event_responses
  for select to authenticated using (public.is_committee());
drop policy if exists "committee deletes responses" on public.event_responses;
create policy "committee deletes responses" on public.event_responses
  for delete to authenticated using (public.is_committee());

grant select on public.open_events to anon, authenticated;
grant insert, update, delete on public.open_events to authenticated;
grant select, delete on public.event_responses to authenticated;

-- ───────────────────────────────────────────────────────────
-- 2. ที่เก็บไฟล์ของผู้สมัคร
-- ───────────────────────────────────────────────────────────
-- ไม่เกิน 10 MB ต่อไฟล์ รับรูป PDF และเอกสาร Office ไม่รับ zip
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('applications', 'applications', false, 10485760, array[
  'image/webp', 'image/jpeg', 'image/png',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- อีเวนต์ที่ยังรับสมัครอยู่
create or replace function public.event_accepting(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.open_events
     where id = p_event and is_public and accepting
       and (closes_at is null or closes_at > now())
  );
$$;
grant execute on function public.event_accepting(uuid) to anon, authenticated;

-- อัปโหลดได้ทุกคน เฉพาะโฟลเดอร์ <id ของอีเวนต์>/ ที่ยังรับสมัคร ชื่อไฟล์เป็น uuid ที่เว็บสุ่ม
-- ไม่มีสิทธิ์อ่าน แก้ หรือเขียนทับ จึงไม่เห็นไฟล์ของผู้สมัครคนอื่น
drop policy if exists "anyone uploads applications" on storage.objects;
create policy "anyone uploads applications" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'applications'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,5}$'
    and public.event_accepting(((storage.foldername(name))[1])::uuid)
  );
drop policy if exists "committee reads applications" on storage.objects;
create policy "committee reads applications" on storage.objects
  for select to authenticated using (bucket_id = 'applications' and public.is_committee());
drop policy if exists "committee deletes applications" on storage.objects;
create policy "committee deletes applications" on storage.objects
  for delete to authenticated using (bucket_id = 'applications' and public.is_committee());

-- กรรมการลบรูปในโฟลเดอร์ events/ ของ bucket media ได้ (รูปที่นำออกจากอีเวนต์ และตอนลบอีเวนต์)
drop policy if exists "committee deletes event media" on storage.objects;
create policy "committee deletes event media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and name like 'events/%' and public.is_committee());

-- ───────────────────────────────────────────────────────────
-- 3. ส่งใบสมัคร
-- ───────────────────────────────────────────────────────────
-- p_answers = { "<id ของช่อง>": ค่า } ข้อความและตัวเลือกเป็น string รูปและไฟล์เป็น {"path": "...", "name": "..."}
create or replace function public.submit_event_response(p_event uuid, p_answers jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  ev public.open_events;
  f jsonb;
  v jsonb;
  s text;
  new_id uuid;
begin
  select * into ev from public.open_events where id = p_event;
  if not found or not ev.is_public then
    raise exception 'ไม่พบอีเวนต์นี้' using errcode = 'P0002';
  end if;
  if not ev.accepting or (ev.closes_at is not null and ev.closes_at <= now()) then
    raise exception 'ปิดรับสมัครแล้ว' using errcode = 'P0001', hint = 'closed';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 100000 then
    raise exception 'ข้อมูลใบสมัครไม่ถูกต้อง' using hint = 'invalid';
  end if;
  -- ห้ามมีคำตอบของช่องที่ไม่มีในฟอร์ม
  if exists (
    select 1 from jsonb_object_keys(p_answers) k
     where not exists (select 1 from jsonb_array_elements(ev.fields) x where x ->> 'id' = k)
  ) then
    raise exception 'ข้อมูลใบสมัครไม่ถูกต้อง' using hint = 'invalid';
  end if;

  for f in select * from jsonb_array_elements(ev.fields) loop
    v := p_answers -> (f ->> 'id');
    if v is null or jsonb_typeof(v) = 'null'
       or (jsonb_typeof(v) = 'string' and btrim(v #>> '{}') = '') then
      if coalesce((f ->> 'required')::boolean, false) then
        raise exception 'ยังไม่ได้กรอก %', f ->> 'label' using hint = 'required:' || (f ->> 'id');
      end if;
      continue;
    end if;
    case f ->> 'type'
      when 'short', 'long', 'choice' then
        if jsonb_typeof(v) <> 'string' then
          raise exception 'คำตอบของ % ไม่ถูกต้อง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
        s := v #>> '{}';
        if (f ->> 'type' = 'short' and char_length(s) > 300)
           or (f ->> 'type' = 'long' and char_length(s) > 5000) then
          raise exception 'คำตอบของ % ยาวเกินไป', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
        if f ->> 'type' = 'choice' and not (coalesce(f -> 'options', '[]'::jsonb) ? s) then
          raise exception 'ตัวเลือกของ % ไม่ถูกต้อง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
      when 'image', 'file' then
        s := v ->> 'path';
        if jsonb_typeof(v) <> 'object' or s is null
           or s !~ ('^' || p_event::text || '/[0-9a-f-]{36}\.[a-z0-9]{2,5}$')
           or char_length(coalesce(v ->> 'name', '')) > 200
           or not exists (select 1 from storage.objects o where o.bucket_id = 'applications' and o.name = s)
        then
          raise exception 'ไฟล์ของ % ไม่ถูกต้อง อัปโหลดใหม่อีกครั้ง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
      else
        raise exception 'ฟอร์มไม่ถูกต้อง' using hint = 'invalid';
    end case;
  end loop;

  -- กันการส่งซ้ำจำนวนมากจนเต็มฐานข้อมูล
  if (select count(*) from public.event_responses where event_id = p_event) >= 5000 then
    raise exception 'อีเวนต์นี้รับใบสมัครครบจำนวนแล้ว' using hint = 'full';
  end if;

  insert into public.event_responses (event_id, answers) values (p_event, p_answers)
  returning id into new_id;
  return new_id;
end;
$$;
grant execute on function public.submit_event_response(uuid, jsonb) to anon, authenticated;
