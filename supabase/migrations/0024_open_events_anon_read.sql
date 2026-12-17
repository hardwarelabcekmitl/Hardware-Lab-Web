-- แก้หน้าอีเวนต์สาธารณะว่างหลังรัน 0022
-- สาเหตุ: กฎ "read public open events" ใน 0022 ใช้ร่วมกันทั้ง anon และ authenticated และเรียก has_perm()
-- แต่ anon ไม่มีสิทธิ์เรียก has_perm() (0020 revoke ไว้) Postgres ตรวจสิทธิ์เรียกฟังก์ชันก่อนประเมินเงื่อนไข
-- คนนอกจึงได้ error "permission denied for function has_perm" แทนรายการอีเวนต์ แม้แถวนั้น is_public
-- วิธีแก้: แยกกฎเป็นสองข้อ คนนอกเห็นเฉพาะ is_public ส่วนสมาชิกที่เข้าสู่ระบบเห็นเพิ่มเมื่อมีสิทธิ์ events.manage
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้

drop policy if exists "read public open events" on public.open_events;
create policy "read public open events" on public.open_events
  for select to anon using (is_public);

drop policy if exists "members read open events" on public.open_events;
create policy "members read open events" on public.open_events
  for select to authenticated using (is_public or public.has_perm('events.manage'));
