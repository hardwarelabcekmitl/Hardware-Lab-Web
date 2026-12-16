-- สิทธิ์ของงานแต่ละส่วน ให้ผ่าน role ได้ (ต่อจาก 0020 และ 0021)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
--
-- กรรมการ (members.role = 'committee') ยังมีทุกสิทธิ์เหมือนเดิม has_perm() คืน true ให้กรรมการเสมอ
-- ไฟล์นี้เปลี่ยนเฉพาะกฎที่เดิมเช็ก is_committee() ให้เช็ก has_perm(...) ของส่วนนั้นแทน คนที่ได้ผลคือสมาชิกที่อยู่ใน role เท่านั้น
--
--   events.manage   อีเวนต์รับสมัคร ใบสมัคร ไฟล์ใบสมัคร รูปใน media/events/
--   posts.manage    โพสต์ (activities) และรูปใน media/posts/
--   members.manage  รายชื่อสมาชิก (เห็นรหัสนักศึกษาและอีเมล) รับ แก้ นำออก แต่ตั้งหรือแก้กรรมการไม่ได้ ตั้งหัวหน้าสายไม่ได้
--   reviews.all     ตรวจผลงานทุกสาย (can_review)
--   catalog.edit    แก้รายการทักษะ รายปี และแผนที่ทุกสาย (can_edit_config)
--   grades.view     อ่านเกรดของทุกคน
--   export          ดาวน์โหลด CSV (ตรวจในโค้ด ข้อมูลในไฟล์ยังอ่านตามสิทธิ์ของผู้ดาวน์โหลด)
--   all             ไม่ให้ผ่าน role กรรมการได้จาก members.role เท่านั้น

alter table public.roles drop constraint if exists roles_perms_known;
alter table public.roles add constraint roles_perms_known check (
  perms <@ array['tab.manage', 'events.manage', 'posts.manage', 'members.manage',
                 'reviews.all', 'catalog.edit', 'grades.view', 'export']::text[]
);

-- ── events.manage ─────────────────────────────────────────
drop policy if exists "read public open events" on public.open_events;
create policy "read public open events" on public.open_events
  for select to anon, authenticated using (is_public or public.has_perm('events.manage'));
drop policy if exists "committee writes open events" on public.open_events;
create policy "committee writes open events" on public.open_events
  for all to authenticated
  using (public.has_perm('events.manage')) with check (public.has_perm('events.manage'));

drop policy if exists "committee reads responses" on public.event_responses;
create policy "committee reads responses" on public.event_responses
  for select to authenticated using (public.has_perm('events.manage'));
drop policy if exists "committee deletes responses" on public.event_responses;
create policy "committee deletes responses" on public.event_responses
  for delete to authenticated using (public.has_perm('events.manage'));

drop policy if exists "committee reads applications" on storage.objects;
create policy "committee reads applications" on storage.objects
  for select to authenticated using (bucket_id = 'applications' and public.has_perm('events.manage'));
drop policy if exists "committee deletes applications" on storage.objects;
create policy "committee deletes applications" on storage.objects
  for delete to authenticated using (bucket_id = 'applications' and public.has_perm('events.manage'));

drop policy if exists "committee deletes event media" on storage.objects;
create policy "committee deletes event media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and name like 'events/%' and public.has_perm('events.manage'));
drop policy if exists "event managers upload event media" on storage.objects;
create policy "event managers upload event media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and name like 'events/%' and public.has_perm('events.manage'));
drop policy if exists "event managers read event media rows" on storage.objects;
create policy "event managers read event media rows" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and name like 'events/%' and public.has_perm('events.manage'));

-- ── posts.manage ──────────────────────────────────────────
drop policy if exists "committee reads all activities" on public.activities;
create policy "committee reads all activities" on public.activities
  for select to authenticated using (public.has_perm('posts.manage'));
drop policy if exists "committee adds activities" on public.activities;
create policy "committee adds activities" on public.activities
  for insert to authenticated with check (public.has_perm('posts.manage'));
drop policy if exists "committee edits activities" on public.activities;
create policy "committee edits activities" on public.activities
  for update to authenticated
  using (public.has_perm('posts.manage')) with check (public.has_perm('posts.manage'));
drop policy if exists "committee deletes activities" on public.activities;
create policy "committee deletes activities" on public.activities
  for delete to authenticated using (public.has_perm('posts.manage'));

-- กฎเดิมของ media ("committee uploads media" ฯลฯ) ยังให้กรรมการทั้ง bucket ส่วนนี้เพิ่มเฉพาะโฟลเดอร์ posts/
drop policy if exists "post managers upload post media" on storage.objects;
create policy "post managers upload post media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and name like 'posts/%' and public.has_perm('posts.manage'));
drop policy if exists "post managers read post media rows" on storage.objects;
create policy "post managers read post media rows" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and name like 'posts/%' and public.has_perm('posts.manage'));
drop policy if exists "post managers delete post media" on storage.objects;
create policy "post managers delete post media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and name like 'posts/%' and public.has_perm('posts.manage'));

-- ── members.manage ────────────────────────────────────────
drop policy if exists "read own member row" on public.members;
create policy "read own member row" on public.members
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.has_perm('members.manage'));

-- ฟังก์ชันเดิมจาก 0015 เปลี่ยนเฉพาะการตรวจสิทธิ์ (admin_set_leads ยังเป็นของกรรมการเท่านั้น)
create or replace function public.admin_add_member(
  p_student_id text, p_email text, p_nickname text, p_year text, p_handle text, p_labs text[], p_role text
) returns bigint language plpgsql security definer set search_path = '' as $$
declare v_name text := lower(btrim(coalesce(p_handle, ''))); v_id bigint;
begin
  if not public.has_perm('members.manage') then raise exception 'ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์จัดการสมาชิก'; end if;
  -- ตั้งกรรมการได้เฉพาะกรรมการ
  if not public.is_committee() then p_role := 'member'; end if;
  if v_name !~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' then
    raise exception 'ชื่อโปรไฟล์ใช้ได้เฉพาะ a ถึง z ตัวเลข และ - ยาว 3 ถึง 30 ตัว';
  end if;
  if btrim(coalesce(p_nickname, '')) = '' then raise exception 'ใส่ชื่อเล่น'; end if;
  if exists (select 1 from public.people where profilename = v_name or legacy_slug = v_name) then
    raise exception 'ชื่อโปรไฟล์นี้มีสมาชิกใช้แล้ว ลองชื่ออื่น';
  end if;
  if exists (select 1 from public.members where student_id = p_student_id or email = lower(btrim(p_email))) then
    raise exception 'รหัสนักศึกษาหรืออีเมลนี้อยู่ในรายชื่อแล้ว';
  end if;
  insert into public.people (profilename, legacy_slug, nickname, year, photo, labs)
    values (v_name, v_name, btrim(p_nickname), p_year, null, p_labs)
    returning id into v_id;
  insert into public.members (student_id, email, nickname, year, person_id, role)
    values (p_student_id, lower(btrim(p_email)), btrim(p_nickname), p_year, v_id, p_role);
  return v_id;
end;
$$;

create or replace function public.admin_update_member(
  p_student_id text, p_nickname text, p_year text, p_role text, p_labs text[], p_public boolean, p_handle text
) returns void language plpgsql security definer set search_path = '' as $$
declare m record; v_id bigint; v_name text := lower(btrim(coalesce(p_handle, '')));
begin
  if not public.has_perm('members.manage') then raise exception 'ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์จัดการสมาชิก'; end if;
  select * into m from public.members where student_id = p_student_id for update;
  if not found then raise exception 'ไม่พบสมาชิกคนนี้'; end if;
  if btrim(coalesce(p_nickname, '')) = '' then raise exception 'ใส่ชื่อเล่น'; end if;
  -- ผู้ที่ไม่ใช่กรรมการเปลี่ยนบทบาทไม่ได้ และแก้ข้อมูลของกรรมการไม่ได้
  if not public.is_committee() then
    if m.role = 'committee' then raise exception 'แก้ข้อมูลของกรรมการได้เฉพาะกรรมการ'; end if;
    p_role := m.role;
  end if;
  if m.email = lower(auth.jwt() ->> 'email') and p_role <> 'committee' then
    raise exception 'ถอดสิทธิ์กรรมการของตัวเองไม่ได้ ให้กรรมการคนอื่นทำ';
  end if;

  v_id := m.person_id;
  if v_id is null and v_name <> '' then
    if v_name !~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' then
      raise exception 'ชื่อโปรไฟล์ใช้ได้เฉพาะ a ถึง z ตัวเลข และ - ยาว 3 ถึง 30 ตัว';
    end if;
    if exists (select 1 from public.people where profilename = v_name or legacy_slug = v_name) then
      raise exception 'ชื่อโปรไฟล์นี้มีสมาชิกใช้แล้ว ลองชื่ออื่น';
    end if;
    insert into public.people (profilename, legacy_slug, nickname, year, photo, labs)
      values (v_name, v_name, btrim(p_nickname), p_year, null, p_labs)
      returning id into v_id;
  end if;

  update public.members
     set nickname = btrim(p_nickname), year = p_year, role = p_role, person_id = v_id
   where student_id = p_student_id;
  if v_id is not null then
    update public.people
       set nickname = btrim(p_nickname), year = p_year, labs = p_labs, is_public = p_public
     where id = v_id;
  end if;
end;
$$;

create or replace function public.admin_remove_member(p_student_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare m record;
begin
  if not public.has_perm('members.manage') then raise exception 'ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์จัดการสมาชิก'; end if;
  select * into m from public.members where student_id = p_student_id for update;
  if not found then raise exception 'ไม่พบสมาชิกคนนี้'; end if;
  if m.role = 'committee' and not public.is_committee() then
    raise exception 'นำกรรมการออกได้เฉพาะกรรมการ';
  end if;
  if m.email = lower(auth.jwt() ->> 'email') then
    raise exception 'นำตัวเองออกไม่ได้ ให้กรรมการคนอื่นทำ';
  end if;
  if m.person_id is not null then
    update public.people set is_public = false, left_at = now() where id = m.person_id;
  end if;
  delete from public.members where student_id = p_student_id;
end;
$$;

-- ── reviews.all และ catalog.edit ──────────────────────────
create or replace function public.can_review(p_target text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_perm('reviews.all')
      or (p_target like 'track:%' and split_part(p_target, ':', 2) = any (public.my_lead_tracks()));
$$;

create or replace function public.can_edit_config(p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_perm('catalog.edit')
      or (p_key like 'map:%' and substring(p_key from 5) = any (public.my_lead_tracks()));
$$;

-- ── grades.view ───────────────────────────────────────────
drop policy if exists "own or committee reads grades" on public.member_grades;
create policy "own or committee reads grades" on public.member_grades
  for select to authenticated
  using (student_id = public.my_student_id() or public.has_perm('grades.view'));

-- เกรดของทุกคนแบบผูกกับ people.id สำหรับภาพรวม ผู้ที่มี grades.view ไม่ต้องอ่านตาราง members (ซึ่งมีรหัสนักศึกษา)
create or replace function public.grades_overview()
returns table (person_id bigint, course_code text, grade text)
language sql stable security definer set search_path = '' as $$
  select m.person_id, g.course_code, g.grade
    from public.member_grades g
    join public.members m on m.student_id = g.student_id
   where public.has_perm('grades.view') and m.person_id is not null;
$$;
revoke all on function public.grades_overview() from public, anon;
grant execute on function public.grades_overview() to authenticated;
