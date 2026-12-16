-- ย้ายรูปการ์ดเดิมของสมาชิก 73 รูปจาก public/landing/people/ ไปที่ Supabase Storage (Pentor สั่ง 15 ธ.ค. 2569)
-- ก่อนรัน: อัปโหลดโฟลเดอร์ cards (รูป WebP ย่อเหลือด้านยาว 800px) ลงใน bucket media ให้ไฟล์อยู่ที่ media/cards/<slug>.webp
-- ช่อง photo เก็บทางในบัคเก็ต เช่น cards/y3-pentor.webp โค้ดต่อที่อยู่ของ Storage ให้ (cardPhotoUrl ใน lib/media.ts)
-- เปลี่ยนเฉพาะแถวที่ยังใช้รูปเดิมในโค้ด รูปที่สมาชิกอัปโหลดเองอยู่ในตาราง profiles และแสดงก่อนรูปนี้อยู่แล้ว
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้

update public.people p
set photo = 'cards/' || f.name || '.webp'
from (
  select regexp_replace(
    regexp_replace(photo, '^/landing/people/(.+)\.jpg$', '\1'),
    '^alumni-', 'grad-'
  ) as name, slug
  from public.people
  where photo like '/landing/people/%.jpg'
) f
where p.slug = f.slug
  and f.name in (
  'grad-bambi', 'grad-cartoon', 'grad-naning', 'grad-oat', 'grad-song', 'grad-tee',
  'grad-view', 'y1-an-an', 'y1-arm', 'y1-captain', 'y1-guide', 'y1-ing', 'y1-it', 'y1-kan',
  'y1-mint', 'y1-mon', 'y1-nannam', 'y1-phak', 'y1-phrom', 'y1-phum', 'y1-ping',
  'y1-pluem', 'y1-riri', 'y1-x', 'y1-xiaoping', 'y1-yuki', 'y2-bank', 'y2-boss', 'y2-chim',
  'y2-ice', 'y2-kafew', 'y2-kao', 'y2-khaokla', 'y2-lenny', 'y2-mor', 'y2-nice',
  'y2-phuenkler', 'y2-pluem', 'y2-poon', 'y2-por', 'y2-prompt', 'y2-see', 'y2-tam',
  'y2-thee', 'y2-toy', 'y2-valen', 'y2-yam', 'y2-zack', 'y2-zen', 'y3-am', 'y3-best',
  'y3-cat', 'y3-diew', 'y3-earth', 'y3-gatjang', 'y3-guide', 'y3-heng', 'y3-ice',
  'y3-idea', 'y3-ishi', 'y3-ken', 'y3-mook', 'y3-pentor', 'y3-punch', 'y3-tata', 'y3-te',
  'y3-tin', 'y4-alice', 'y4-ice', 'y4-in', 'y4-iq', 'y4-te', 'y4-tim'
  );

-- ตรวจผล: แถวที่ยังเหลือทางเดิมควรเป็นศูนย์
select count(*) filter (where photo like 'cards/%') as moved,
       count(*) filter (where photo like '/landing/%') as still_local,
       count(*) filter (where photo is null) as no_photo
from public.people;
