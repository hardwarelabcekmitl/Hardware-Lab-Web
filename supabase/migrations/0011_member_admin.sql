-- จัดการสมาชิกจากหน้าเว็บ การ์ดที่ซ่อนจากหน้าสาธารณะ และประกาศของกรรมการ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0010 ก่อน
--
-- ก่อนไฟล์นี้ การรับสมาชิกใหม่ ตั้งกรรมการ และแก้ชั้นปี ต้องทำด้วย SQL
-- บทบาทมีสองแบบตามเดิม: member กับ committee (ร่างแรก รอตารางบทบาทกับสิทธิ์จาก Pentor ถ้าจะแยกละเอียดกว่านี้)

-- 1. สมาชิกที่ออกจากแล็บแล้ว: เก็บการ์ดไว้ (ประวัติรอบสอนและผลตรวจยังอ้างถึง) แต่ไม่แสดงที่ไหน
alter table public.people add column if not exists left_at timestamptz;

-- 2. สมาชิกที่ล็อกอินแล้วเห็นการ์ดและโปรไฟล์ของสมาชิกทุกคน รวมคนที่ซ่อนจากหน้าสาธารณะ
--    คนนอกยังเห็นเฉพาะการ์ดที่ is_public ตามกฎเดิม
drop policy if exists "members read all people" on public.people;
create policy "members read all people" on public.people
  for select to authenticated using (public.is_member());

drop policy if exists "members read all profiles" on public.profiles;
create policy "members read all profiles" on public.profiles
  for select to authenticated using (public.is_member());

-- 3. รับสมาชิกใหม่: สร้างการ์ดและบัญชีล็อกอินพร้อมกัน คืน slug ของการ์ด
--    slug = y<ชั้นปีตอนรับ>-<ชื่อในลิงก์> และไม่เปลี่ยนเมื่อเลื่อนชั้นปี ลิงก์โปรไฟล์จึงไม่ตาย
create or replace function public.admin_add_member(
  p_student_id text, p_email text, p_nickname text, p_year text, p_handle text, p_labs text[], p_role text
) returns text language plpgsql security definer set search_path = '' as $$
declare v_slug text;
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  if p_handle !~ '^[a-z0-9]{2,20}$' then raise exception 'ชื่อในลิงก์ใช้ได้เฉพาะ a ถึง z และตัวเลข 2 ถึง 20 ตัว'; end if;
  if btrim(coalesce(p_nickname, '')) = '' then raise exception 'ใส่ชื่อเล่น'; end if;
  v_slug := (case when p_year = 'grad' then 'grad' else 'y' || p_year end) || '-' || p_handle;
  if exists (select 1 from public.people where slug = v_slug) then
    raise exception 'ชื่อในลิงก์นี้มีคนใช้แล้ว ลองชื่ออื่น';
  end if;
  if exists (select 1 from public.members where student_id = p_student_id or email = lower(btrim(p_email))) then
    raise exception 'รหัสนักศึกษาหรืออีเมลนี้อยู่ในรายชื่อแล้ว';
  end if;
  insert into public.people (slug, nickname, year, photo, labs)
    values (v_slug, btrim(p_nickname), p_year, null, p_labs);
  insert into public.members (student_id, email, nickname, year, person_slug, role)
    values (p_student_id, lower(btrim(p_email)), btrim(p_nickname), p_year, v_slug, p_role);
  return v_slug;
end;
$$;

-- 4. แก้สมาชิก: ชื่อเล่น ชั้นปี บทบาท แล็บ และการแสดงในหน้าสาธารณะ
--    สมาชิกที่ยังไม่มีการ์ด ใส่ p_handle เพื่อสร้างการ์ดให้
create or replace function public.admin_update_member(
  p_student_id text, p_nickname text, p_year text, p_role text, p_labs text[], p_public boolean, p_handle text
) returns void language plpgsql security definer set search_path = '' as $$
declare m record; v_slug text;
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  select * into m from public.members where student_id = p_student_id for update;
  if not found then raise exception 'ไม่เจอสมาชิกคนนี้'; end if;
  if btrim(coalesce(p_nickname, '')) = '' then raise exception 'ใส่ชื่อเล่น'; end if;
  -- กันกรรมการถอดสิทธิ์ตัวเองจนไม่เหลือใครจัดการได้
  if m.email = lower(auth.jwt() ->> 'email') and p_role <> 'committee' then
    raise exception 'ถอดสิทธิ์กรรมการของตัวเองไม่ได้ ให้กรรมการคนอื่นทำ';
  end if;

  v_slug := m.person_slug;
  if v_slug is null and coalesce(p_handle, '') <> '' then
    if p_handle !~ '^[a-z0-9]{2,20}$' then raise exception 'ชื่อในลิงก์ใช้ได้เฉพาะ a ถึง z และตัวเลข 2 ถึง 20 ตัว'; end if;
    v_slug := (case when p_year = 'grad' then 'grad' else 'y' || p_year end) || '-' || p_handle;
    if exists (select 1 from public.people where slug = v_slug) then
      raise exception 'ชื่อในลิงก์นี้มีคนใช้แล้ว ลองชื่ออื่น';
    end if;
    insert into public.people (slug, nickname, year, photo, labs)
      values (v_slug, btrim(p_nickname), p_year, null, p_labs);
  end if;

  update public.members
     set nickname = btrim(p_nickname), year = p_year, role = p_role, person_slug = v_slug
   where student_id = p_student_id;
  if v_slug is not null then
    update public.people
       set nickname = btrim(p_nickname), year = p_year, labs = p_labs, is_public = p_public
     where slug = v_slug;
  end if;
end;
$$;

-- 5. นำสมาชิกออก: ล็อกอินไม่ได้อีก เกรดถูกลบ (ตาม foreign key) การ์ดถูกซ่อนจากทุกหน้า
--    ระดับทักษะ โปรไฟล์ และประวัติยังอยู่ในฐานข้อมูล ถ้าต้องลบถาวรให้ลบแถวใน people ที่หน้า Table Editor
create or replace function public.admin_remove_member(p_student_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare m record;
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  select * into m from public.members where student_id = p_student_id for update;
  if not found then raise exception 'ไม่เจอสมาชิกคนนี้'; end if;
  if m.email = lower(auth.jwt() ->> 'email') then
    raise exception 'นำตัวเองออกไม่ได้ ให้กรรมการคนอื่นทำ';
  end if;
  if m.person_slug is not null then
    update public.people set is_public = false, left_at = now() where slug = m.person_slug;
  end if;
  delete from public.members where student_id = p_student_id;
end;
$$;

revoke all on function public.admin_add_member(text, text, text, text, text, text[], text) from public, anon;
revoke all on function public.admin_update_member(text, text, text, text, text[], boolean, text) from public, anon;
revoke all on function public.admin_remove_member(text) from public, anon;
grant execute on function public.admin_add_member(text, text, text, text, text, text[], text) to authenticated;
grant execute on function public.admin_update_member(text, text, text, text, text[], boolean, text) to authenticated;
grant execute on function public.admin_remove_member(text) to authenticated;

-- 6. ประกาศของกรรมการ ใช้ตาราง notes ที่ target = 'lab:announce'
--    ตั้งประกาศได้เฉพาะกรรมการ สมาชิกทุกคนตอบในเธรดของประกาศได้
drop policy if exists "members add notes" on public.notes;
create policy "members add notes" on public.notes
  for insert to authenticated
  with check (
    public.is_member()
    and (target <> 'lab:announce' or parent_id is not null or public.is_committee())
  );
