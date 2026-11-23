-- ที่เก็บรูปของโพสต์ใน Supabase Storage ใช้แทน Cloudflare R2 (ตัดสินใจ 24 พ.ย. 2569 เพราะไม่ต้องใช้บัตร)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้

-- bucket "media" เปิดให้ดูรูปได้ทุกคน รับเฉพาะรูป WebP JPEG PNG ไม่เกิน 2 MB ต่อไฟล์
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- อัปโหลดได้เฉพาะกรรมการ ไม่มีสิทธิ์แก้หรือลบผ่านเว็บ (ลบได้ที่หน้า Storage ของ Supabase)
drop policy if exists "committee uploads media" on storage.objects;
create policy "committee uploads media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_committee());
