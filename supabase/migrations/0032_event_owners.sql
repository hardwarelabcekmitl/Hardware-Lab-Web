-- ผู้รับผิดชอบของอีเวนต์รับสมัคร
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run ต้องรัน 0024 ก่อน รันซ้ำได้
--
-- กติกา
--   กรรมการเห็นและจัดการได้ทุกอีเวนต์
--   ผู้มีสิทธิ์ events.manage เห็นและจัดการได้เฉพาะอีเวนต์ที่ตนอยู่ใน owners
--     หรืออีเวนต์ที่เปิด shared (ผู้มีสิทธิ์รับสมัครทุกคนเห็น)
--   "จัดการ" คือ แก้ ลบ ดูใบสมัคร เปิดไฟล์ของผู้สมัคร และดาวน์โหลด Excel
--   อีเวนต์ที่สร้างก่อนไฟล์นี้ไม่มีผู้รับผิดชอบ จึงตั้ง shared = true ไว้ ผู้ที่เคยเห็นจะยังเห็นเหมือนเดิม
--   คนนอกและสมาชิกทั่วไปยังเห็นอีเวนต์ที่ is_public เหมือนเดิม (กฎจาก 0024)

alter table public.open_events add column if not exists owners bigint[] not null default '{}';
alter table public.open_events add column if not exists shared boolean;
update public.open_events set shared = true where shared is null;
alter table public.open_events alter column shared set default false;
alter table public.open_events alter column shared set not null;
alter table public.open_events drop constraint if exists open_events_owners_size;
alter table public.open_events add constraint open_events_owners_size check (cardinality(owners) <= 30);

-- จัดการอีเวนต์จากค่าในแถวได้ไหม (ใช้ในกฎของ open_events เอง)
create or replace function public.can_manage_event_row(p_owners bigint[], p_shared boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee()
      or (public.has_perm('events.manage')
          and (p_shared or public.my_person_id() = any (coalesce(p_owners, '{}'))));
$$;
revoke all on function public.can_manage_event_row(bigint[], boolean) from public, anon;
grant execute on function public.can_manage_event_row(bigint[], boolean) to authenticated;

-- จัดการอีเวนต์จาก id ได้ไหม (ใช้กับใบสมัครและไฟล์ใน bucket applications ซึ่งโฟลเดอร์แรกคือ id ของอีเวนต์)
create or replace function public.can_manage_event(p_event text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.can_manage_event_row(e.owners, e.shared)
      from public.open_events e
     where p_event ~ '^[0-9a-f-]{36}$' and e.id = p_event::uuid
  ), false);
$$;
revoke all on function public.can_manage_event(text) from public, anon;
grant execute on function public.can_manage_event(text) to authenticated;

-- open_events
drop policy if exists "members read open events" on public.open_events;
create policy "members read open events" on public.open_events
  for select to authenticated using (is_public or public.can_manage_event_row(owners, shared));

drop policy if exists "committee writes open events" on public.open_events;
drop policy if exists "event managers add open events" on public.open_events;
create policy "event managers add open events" on public.open_events
  for insert to authenticated
  with check (public.has_perm('events.manage') and public.can_manage_event_row(owners, shared));
drop policy if exists "event managers edit open events" on public.open_events;
create policy "event managers edit open events" on public.open_events
  for update to authenticated
  using (public.can_manage_event_row(owners, shared))
  with check (public.can_manage_event_row(owners, shared));
drop policy if exists "event managers delete open events" on public.open_events;
create policy "event managers delete open events" on public.open_events
  for delete to authenticated using (public.can_manage_event_row(owners, shared));

-- ใบสมัคร
drop policy if exists "committee reads responses" on public.event_responses;
create policy "committee reads responses" on public.event_responses
  for select to authenticated using (public.can_manage_event(event_id::text));
drop policy if exists "committee deletes responses" on public.event_responses;
create policy "committee deletes responses" on public.event_responses
  for delete to authenticated using (public.can_manage_event(event_id::text));

-- ไฟล์ของผู้สมัคร: <event id>/<ไฟล์>
drop policy if exists "committee reads applications" on storage.objects;
create policy "committee reads applications" on storage.objects
  for select to authenticated
  using (bucket_id = 'applications' and public.can_manage_event((storage.foldername(name))[1]));
drop policy if exists "committee deletes applications" on storage.objects;
create policy "committee deletes applications" on storage.objects
  for delete to authenticated
  using (bucket_id = 'applications' and public.can_manage_event((storage.foldername(name))[1]));
