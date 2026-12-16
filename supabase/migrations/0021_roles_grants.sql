-- สิทธิ์ระดับตารางของ roles และ member_roles ที่ 0020 ลืมให้
-- ฐานข้อมูลนี้ไม่ให้สิทธิ์ตารางใหม่โดยอัตโนมัติ ต้อง grant เอง (แบบเดียวกับ 0016) กฎของตาราง (RLS) ใน 0020 ยังคุมว่าใครอ่านหรือแก้ได้
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, update, delete on public.member_roles to authenticated;
revoke all on public.roles from anon;
revoke all on public.member_roles from anon;
