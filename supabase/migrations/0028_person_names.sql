-- ชื่อและนามสกุลของสมาชิก (Pentor สั่ง 20 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0023 ก่อน
--
-- เดิมเว็บมีแค่ชื่อเล่น ไฟล์นี้เพิ่มชื่อและนามสกุล โดยแยกเป็นตารางของตัวเอง ไม่ใส่เป็นช่องในตาราง people
-- เหตุผล: คนนอกอ่านตาราง people ได้ทุกช่องของการ์ดที่เป็นสาธารณะ ถ้าใส่ชื่อไว้ที่นั่น ชื่อจะหลุดแม้เจ้าของไม่ได้เปิดแสดง
--
-- กติกาที่ Pentor ตัดสิน
-- - สมาชิกที่เข้าสู่ระบบเห็นชื่อและนามสกุลของสมาชิกทุกคน
-- - คนนอกเห็นเฉพาะของคนที่เปิดแสดงเอง (show_public) ค่าเริ่มต้นคือไม่แสดง
-- - เจ้าของเปิดปิดการแสดงเองได้ที่หน้าแก้โปรไฟล์ (ฟังก์ชัน set_name_public) แต่แก้ตัวชื่อเองไม่ได้
-- - คนที่ใส่และแก้ชื่อได้: กรรมการ และสมาชิกที่ได้สิทธิ์ members.manage
-- ชื่อจริงของสมาชิกห้ามอยู่ในไฟล์ของ repo นี้ (repo ที่ deploy เปิดสาธารณะ) ใส่ผ่านหน้าเว็บหรือ SQL Editor เท่านั้น

create table if not exists public.person_names (
  person_id   bigint primary key references public.people (id) on delete cascade,
  first_name  text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name   text not null default '' check (char_length(last_name) <= 60),
  show_public boolean not null default false,
  updated_at  timestamptz not null default now()
);

alter table public.person_names enable row level security;

-- คนนอกกับสมาชิกใช้กฎคนละข้อ เพราะ anon เรียก is_member() และ has_perm() ไม่ได้ (บทเรียนจาก 0024)
drop policy if exists "anyone reads public names" on public.person_names;
create policy "anyone reads public names" on public.person_names
  for select to anon
  using (show_public and exists (
    select 1 from public.people p where p.id = person_id and p.is_public and p.left_at is null));
-- บัญชีที่เข้าสู่ระบบแต่ไม่ใช่สมาชิก (เช่น ผู้สมัครอีเวนต์) เห็นเท่าคนนอก
drop policy if exists "members read names" on public.person_names;
create policy "members read names" on public.person_names
  for select to authenticated
  using (public.is_member() or (show_public and exists (
    select 1 from public.people p where p.id = person_id and p.is_public and p.left_at is null)));
drop policy if exists "member managers write names" on public.person_names;
create policy "member managers write names" on public.person_names
  for all to authenticated
  using (public.has_perm('members.manage')) with check (public.has_perm('members.manage'));

revoke all on public.person_names from anon;
grant select on public.person_names to anon;
grant select, insert, update, delete on public.person_names to authenticated;

-- เจ้าของเปิดปิดการแสดงชื่อของตัวเองในหน้าสาธารณะ แก้ได้เฉพาะช่อง show_public ของแถวตัวเอง
create or replace function public.set_name_public(p_show boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me bigint := public.my_person_id();
begin
  if me is null then raise exception 'บัญชีนี้ยังไม่มีโปรไฟล์'; end if;
  update public.person_names
     set show_public = coalesce(p_show, false), updated_at = now()
   where person_id = me;
  if not found then
    raise exception 'ยังไม่มีชื่อและนามสกุลในระบบ แจ้งกรรมการแล็บให้เพิ่มก่อน';
  end if;
end;
$$;
revoke all on function public.set_name_public(boolean) from public, anon;
grant execute on function public.set_name_public(boolean) to authenticated;
