-- ให้กรรมการลบโพสต์และรูปของโพสต์ได้จากหน้าเว็บ (Pentor ขอ 24 พ.ย. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
-- ลบแล้วกู้คืนไม่ได้ หน้าเว็บจึงถามยืนยันก่อนทุกครั้ง

drop policy if exists "committee deletes activities" on public.activities;
create policy "committee deletes activities" on public.activities
  for delete to authenticated using (public.is_committee());
grant delete on public.activities to authenticated;

-- ลบรูปออกจาก bucket media ได้ เพื่อไม่ให้รูปของโพสต์ที่ลบแล้วกินพื้นที่ 1 GB
-- การลบไฟล์ใน Storage ต้องมีสิทธิ์อ่านแถวของไฟล์ด้วย จึงเพิ่มทั้ง select และ delete
drop policy if exists "committee reads media rows" on storage.objects;
create policy "committee reads media rows" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_committee());

drop policy if exists "committee deletes media" on storage.objects;
create policy "committee deletes media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_committee());
