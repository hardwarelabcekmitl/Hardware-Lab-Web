-- สมาชิกแก้ชื่อและนามสกุลของตัวเองได้ (Pentor สั่ง 20 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0028 ก่อน
--
-- 0028 ให้เจ้าของเปิดปิดการแสดงชื่อได้อย่างเดียว ส่วนตัวชื่อแก้ได้เฉพาะกรรมการ
-- ชื่อชุดแรกนำเข้าจากฟอร์มค่าสมาชิก จึงมีโอกาสสะกดผิด ไฟล์นี้ให้เจ้าของแก้ชื่อของตัวเองได้ที่หน้าแก้โปรไฟล์
-- ฟังก์ชันแก้ได้เฉพาะแถวของคนที่เรียก และไม่แตะการตั้งค่าแสดงสาธารณะ
-- คนที่ยังไม่มีชื่อในระบบใส่ชื่อของตัวเองได้ด้วยฟังก์ชันเดียวกัน เจ้าของลบชื่อตัวเองไม่ได้ (กรรมการลบได้ที่ /manage/members)

create or replace function public.set_my_name(p_first text, p_last text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me bigint := public.my_person_id();
  f  text := btrim(coalesce(p_first, ''));
  l  text := btrim(coalesce(p_last, ''));
begin
  if me is null then raise exception 'บัญชีนี้ยังไม่มีโปรไฟล์'; end if;
  if char_length(f) = 0 then raise exception 'ใส่ชื่อ'; end if;
  if char_length(f) > 60 or char_length(l) > 60 then
    raise exception 'ชื่อและนามสกุลยาวได้ช่องละไม่เกิน 60 ตัวอักษร';
  end if;
  insert into public.person_names (person_id, first_name, last_name)
  values (me, f, l)
  on conflict (person_id) do update
    set first_name = excluded.first_name, last_name = excluded.last_name, updated_at = now();
end;
$$;
revoke all on function public.set_my_name(text, text) from public, anon;
grant execute on function public.set_my_name(text, text) to authenticated;
