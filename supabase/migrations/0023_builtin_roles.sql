-- ย้ายกรรมการมาใช้ role ทั้งระบบ และเพิ่ม role พื้นฐานสองอัน: สมาชิก และกรรมการ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run ต้องรัน 0020 ถึง 0022 ก่อน รันซ้ำได้
--
-- หลังรันไฟล์นี้
--   ใครเป็นกรรมการ ดูจาก role "committee" (member_roles) ไม่ใช่ members.role อีกต่อไป
--   members.role ไม่ถูกอ่านหรือเขียนแล้ว คงคอลัมน์ไว้เป็นประวัติและใช้ย้อนกลับ (ดูท้ายไฟล์)
--   role "committee" มีสิทธิ์ all เปลี่ยนสิทธิ์ไม่ได้ ลบไม่ได้ ต้องมีกรรมการอย่างน้อยหนึ่งคน และนำตัวเองออกไม่ได้
--   role "member" คือสมาชิกทุกคนที่อยู่ในตาราง members อัตโนมัติ เพิ่มหรือนำคนออกไม่ได้ ลบไม่ได้ เลือกสิทธิ์ได้
--     สิทธิ์ที่ติ๊กให้ role นี้ สมาชิกทุกคนได้ทันที
--   is_committee(), has_perm(), my_perms() อ่านจาก role ทั้งหมด กฎของตารางเดิมทุกข้อจึงย้ายตามโดยไม่ต้องแก้

alter table public.roles add column if not exists builtin boolean not null default false;

-- สิทธิ์ all มีได้เฉพาะ role กรรมการ
alter table public.roles drop constraint if exists roles_perms_known;
alter table public.roles add constraint roles_perms_known check (
  (key = 'committee' and perms = array['all']::text[])
  or (key <> 'committee' and perms <@ array['tab.manage', 'events.manage', 'posts.manage', 'members.manage',
                                            'reviews.all', 'catalog.edit', 'grades.view', 'export']::text[])
);

insert into public.roles (key, name, description, perms, builtin) values
  ('committee', 'กรรมการ', 'ทำได้ทุกอย่างในเว็บ รวมถึงจัดการ role', array['all'], true),
  ('member', 'สมาชิก', 'สมาชิกทุกคนในรายชื่ออยู่ใน role นี้อัตโนมัติ', '{}', true)
on conflict (key) do update set builtin = true, perms = case when excluded.key = 'committee' then array['all'] else public.roles.perms end;

-- ย้ายกรรมการจาก members.role ครั้งแรกครั้งเดียว ถ้ามีกรรมการใน role แล้ว (รันซ้ำ) จะข้าม
-- เพื่อไม่ให้คนที่ถูกนำออกจากกรรมการทางหน้าเว็บกลับมาเป็นกรรมการ เพราะ members.role ไม่อัปเดตแล้ว
-- กรรมการเดิมทุกคนต้องมีการ์ด (people.id) เพราะ role ผูกกับ people.id ถ้ามีคนที่ไม่มีการ์ด ให้สร้างการ์ดก่อนแล้วรันใหม่
do $$
declare n int;
begin
  if exists (select 1 from public.member_roles where role_key = 'committee') then return; end if;
  select count(*) into n from public.members where role = 'committee' and person_id is null;
  if n > 0 then
    raise exception 'มีกรรมการ % คนที่ยังไม่มีการ์ด เพิ่มการ์ดให้ที่หน้าจัดการสมาชิกก่อน แล้วรันไฟล์นี้ใหม่', n;
  end if;
  if not exists (select 1 from public.members where role = 'committee') then
    raise exception 'ไม่พบกรรมการใน members.role จึงยังไม่ย้าย';
  end if;
end;
$$;

insert into public.member_roles (person_id, role_key)
select person_id, 'committee' from public.members
 where role = 'committee'
   and not exists (select 1 from public.member_roles where role_key = 'committee')
on conflict do nothing;

-- กรรมการของคน คนหนึ่ง ใช้ในฟังก์ชันอื่น
create or replace function public.person_is_committee(p_person bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.member_roles mr join public.roles r on r.key = mr.role_key
     where mr.person_id = p_person and 'all' = any (r.perms)
  );
$$;
revoke all on function public.person_is_committee(bigint) from public, anon;
grant execute on function public.person_is_committee(bigint) to authenticated;

create or replace function public.is_committee()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.person_is_committee(public.my_person_id());
$$;

create or replace function public.has_perm(p_perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee()
      or exists (
        select 1 from public.member_roles mr join public.roles r on r.key = mr.role_key
         where mr.person_id = public.my_person_id() and p_perm = any (r.perms)
      )
      or (public.is_member() and exists (
        select 1 from public.roles where key = 'member' and p_perm = any (perms)
      ));
$$;

create or replace function public.my_perms()
returns text[] language sql stable security definer set search_path = '' as $$
  select case
    when public.is_committee() then array['all']
    else coalesce((
      select array_agg(distinct p order by p) from (
        select unnest(r.perms) p
          from public.member_roles mr join public.roles r on r.key = mr.role_key
         where mr.person_id = public.my_person_id()
        union
        select unnest(perms) from public.roles where key = 'member' and public.is_member()
      ) x
    ), '{}')
  end;
$$;

-- กัน role พื้นฐาน: ลบไม่ได้ เปลี่ยน key ไม่ได้
create or replace function public.roles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.builtin then raise exception 'role พื้นฐานลบไม่ได้'; end if;
    return old;
  end if;
  if old.builtin and (new.key <> old.key or not new.builtin) then
    raise exception 'role พื้นฐานเปลี่ยน key ไม่ได้';
  end if;
  return new;
end;
$$;
drop trigger if exists roles_guard on public.roles;
create trigger roles_guard before update or delete on public.roles
  for each row execute function public.roles_guard();

-- กันสมาชิกใน role: role สมาชิกเป็นอัตโนมัติ กรรมการต้องเหลืออย่างน้อยหนึ่งคน และนำตัวเองออกจากกรรมการไม่ได้
create or replace function public.member_roles_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.role_key = 'member' then
      raise exception 'สมาชิกทุกคนอยู่ใน role สมาชิกอัตโนมัติ ไม่ต้องเพิ่ม';
    end if;
    return new;
  end if;
  if old.role_key = 'committee' then
    if old.person_id = public.my_person_id() then
      raise exception 'นำตัวเองออกจากกรรมการไม่ได้ ให้กรรมการคนอื่นทำ';
    end if;
    if (select count(*) from public.member_roles where role_key = 'committee') <= 1 then
      raise exception 'ต้องมีกรรมการอย่างน้อยหนึ่งคน';
    end if;
  end if;
  return old;
end;
$$;
drop trigger if exists member_roles_guard on public.member_roles;
create trigger member_roles_guard before insert or delete on public.member_roles
  for each row execute function public.member_roles_guard();

-- ฟังก์ชันจัดการสมาชิก: ไม่ตั้งบทบาทอีกต่อไป (คัดลอกจาก 0022 แก้เฉพาะส่วนบทบาท)
create or replace function public.admin_add_member(
  p_student_id text, p_email text, p_nickname text, p_year text, p_handle text, p_labs text[], p_role text
) returns bigint language plpgsql security definer set search_path = '' as $$
declare v_name text := lower(btrim(coalesce(p_handle, ''))); v_id bigint;
begin
  if not public.has_perm('members.manage') then raise exception 'ทำได้เฉพาะกรรมการ และผู้ที่มีสิทธิ์จัดการสมาชิก'; end if;
  -- บทบาทตั้งที่หน้า role (0023) p_role คงไว้ให้โค้ดเดิมเรียกได้ แต่ไม่ใช้แล้ว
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
    values (p_student_id, lower(btrim(p_email)), btrim(p_nickname), p_year, v_id, 'member');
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
  -- บทบาทตั้งที่หน้า role (0023) p_role ไม่ใช้แล้ว ผู้ที่ไม่ใช่กรรมการแก้ข้อมูลของกรรมการไม่ได้
  if not public.is_committee() and public.person_is_committee(m.person_id) then
    raise exception 'แก้ข้อมูลของกรรมการได้เฉพาะกรรมการ';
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
     set nickname = btrim(p_nickname), year = p_year, person_id = v_id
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
  if public.person_is_committee(m.person_id) and not public.is_committee() then
    raise exception 'นำกรรมการออกได้เฉพาะกรรมการ';
  end if;
  if m.email = lower(auth.jwt() ->> 'email') then
    raise exception 'นำตัวเองออกไม่ได้ ให้กรรมการคนอื่นทำ';
  end if;
  if m.person_id is not null then
    update public.people set is_public = false, left_at = now() where id = m.person_id;
    -- role ของคนที่ออกแล้วนำออกด้วย (trigger กันไม่ให้นำกรรมการคนสุดท้ายออก)
    delete from public.member_roles where person_id = m.person_id;
  end if;
  delete from public.members where student_id = p_student_id;
end;
$$;

-- ย้อนกลับ (ถ้าจำเป็น): เขียน members.role จาก role กลับ แล้วรัน is_committee ของ 0002 ใหม่
--   update public.members m set role = case when public.person_is_committee(m.person_id) then 'committee' else 'member' end;
