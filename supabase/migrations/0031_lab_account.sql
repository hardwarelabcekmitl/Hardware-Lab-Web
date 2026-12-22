-- บัญชีกลางของแล็บ hardwarelab.ce.kmitl@gmail.com เข้าสู่ระบบได้และเป็นกรรมการ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run ต้องรัน 0023 ก่อน รันซ้ำได้
--
-- สิ่งที่ไฟล์นี้ทำ
--   1. ยกเว้นอีเมลนี้ใน constraint ของ members (เดิมบังคับ @kmitl.ac.th) โค้ดยกเว้นที่ EXTRA_MEMBER_EMAILS ใน lib/supabase/env.ts
--   2. สร้างการ์ดที่ซ่อนจากหน้าสาธารณะ และแถวใน members ที่ใช้รหัส 00000000 แทนรหัสนักศึกษา
--   3. เพิ่มบัญชีนี้เข้า role กรรมการ
-- ชื่อเล่นและชั้นปีของการ์ดแก้ได้ที่ /manage/members เปลี่ยนเป็น role อื่นได้ที่ /manage/roles
--
-- ความปลอดภัย: ใครเข้าบัญชี Gmail นี้ได้ ก็จัดการเว็บได้ทั้งหมด ต้องเปิดการยืนยันตัวตนสองขั้นของบัญชีนี้
-- ยกเลิกภายหลัง: นำบัญชีออกที่ /manage/members แล้วลบอีเมลออกจาก EXTRA_MEMBER_EMAILS

-- 1. constraint ของอีเมล (ชื่อเดิมตั้งอัตโนมัติจาก 0002 จึงค้นจากเนื้อหา)
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.members'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%kmitl.ac.th%'
  loop
    execute format('alter table public.members drop constraint %I', c);
  end loop;
end;
$$;
alter table public.members add constraint members_email_check check (
  email = lower(email)
  and (email like '%@kmitl.ac.th' or email in ('hardwarelab.ce.kmitl@gmail.com'))
);

-- 2. การ์ดและแถวใน members
do $$
declare v_id bigint;
begin
  if exists (select 1 from public.members where email = 'hardwarelab.ce.kmitl@gmail.com') then
    return;
  end if;
  if exists (select 1 from public.members where student_id = '00000000') then
    raise exception 'รหัส 00000000 มีคนใช้แล้ว แก้รหัสในไฟล์นี้ก่อนรัน';
  end if;
  select id into v_id from public.people where profilename = 'hwlab' or legacy_slug = 'hwlab';
  if v_id is null then
    insert into public.people (profilename, legacy_slug, nickname, year, photo, labs, is_public)
      values ('hwlab', 'hwlab', 'บัญชีแล็บ', 'grad', null, array['hardware'], false)
      returning id into v_id;
  end if;
  insert into public.members (student_id, email, nickname, year, person_id, role)
    values ('00000000', 'hardwarelab.ce.kmitl@gmail.com', 'บัญชีแล็บ', 'grad', v_id, 'member');
end;
$$;

-- 3. role กรรมการ
insert into public.member_roles (person_id, role_key)
select person_id, 'committee' from public.members
 where email = 'hardwarelab.ce.kmitl@gmail.com' and person_id is not null
on conflict do nothing;
