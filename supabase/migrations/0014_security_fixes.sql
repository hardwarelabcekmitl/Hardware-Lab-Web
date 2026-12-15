-- ปิดช่องโหว่ที่เจอตอนตรวจความปลอดภัยก่อนเปิด repo เป็น public (15 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0013 ก่อน

-- ───────────────────────────────────────────────────────────
-- 1. ห้องคุยของคู่มือที่เห็นเฉพาะกรรมการ
--    เดิมสมาชิกทุกคนอ่านข้อความในห้องคุยได้ทุกห้อง รวมห้องของคู่มือเฉพาะกรรมการ (ตัวคู่มือถูกซ่อนแล้ว แต่ห้องคุยไม่ถูกซ่อน)
--    ตอนนี้ห้อง 'guide:<id>' อ่านและเขียนได้เฉพาะคนที่เห็นคู่มือนั้น
--    คำถามย่อยไปที่ตาราง guides ใช้สิทธิ์ของคนที่ถาม กฎของ guides จึงตัดสินให้เอง
-- ───────────────────────────────────────────────────────────
drop policy if exists "members read notes" on public.notes;
create policy "members read notes" on public.notes for select to authenticated
  using (
    public.is_member()
    and (target not like 'guide:%' or exists (select 1 from public.guides g where 'guide:' || g.id = target))
  );

drop policy if exists "members add notes" on public.notes;
create policy "members add notes" on public.notes for insert to authenticated
  with check (
    public.is_member()
    and (target <> 'lab:announce' or parent_id is not null or public.is_committee())
    and (target not like 'guide:%' or exists (select 1 from public.guides g where 'guide:' || g.id = target))
  );

-- ห้องคุยต้องผูกกับเรื่องที่มีชนิดถูกต้องเท่านั้น (เดิมรับข้อความอะไรก็ได้ยาว 3 ถึง 80 ตัว)
-- not valid = ไม่ตรวจข้อความเก่า ตรวจเฉพาะข้อความใหม่
alter table public.notes drop constraint if exists notes_target_format;
alter table public.notes add constraint notes_target_format check (
  target ~ '^(course:[0-9]{8}|basic:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}:[a-z0-9-]{1,40}|lab:announce|project:[0-9]{1,9}|guide:[0-9]{1,9})$'
) not valid;

-- ───────────────────────────────────────────────────────────
-- 2. รูปโปรไฟล์ต้องอยู่ในที่เก็บรูปของแล็บ
--    เดิมรับลิงก์ https อะไรก็ได้ เจ้าของแถวจึงใส่รูปจากเว็บอื่นให้ขึ้นบนหน้าสาธารณะได้ หน้าเว็บกรองซ้ำตอนแสดงด้วย (lib/profiles.ts)
-- ───────────────────────────────────────────────────────────
alter table public.profiles drop constraint if exists profiles_photo_in_storage;
alter table public.profiles add constraint profiles_photo_in_storage check (
  photo is null or photo ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/'
) not valid;
