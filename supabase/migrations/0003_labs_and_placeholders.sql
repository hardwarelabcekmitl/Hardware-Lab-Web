-- แล็บของสมาชิก สมาชิกที่ยังไม่มีรูป และแก้ชื่อเล่น
-- รันหลัง 0002_members_login.sql รันซ้ำได้

-- 1. แล็บที่แต่ละคนอยู่ ตามที่ตอบในฟอร์มสมาชิก: hardware, smc (Smart City Research Center KMITL ชื่อเดิม SML)
alter table public.people add column if not exists labs text[] not null default '{hardware}';
alter table public.people drop constraint if exists people_labs_check;
alter table public.people add constraint people_labs_check check (labs <@ array['hardware', 'smc'] and cardinality(labs) > 0);

update public.people set labs = '{hardware,smc}'
 where slug in ('y3-pentor', 'y3-idea', 'y3-cat', 'y3-ken', 'y2-zack', 'y2-mor', 'grad-oat', 'grad-song', 'grad-tee');
update public.people set labs = '{smc}'
 where slug in ('y3-best', 'y2-por', 'y2-pluem', 'y1-ing', 'y1-phum', 'grad-view', 'grad-bambi', 'grad-naning', 'grad-cartoon');

-- 2. แตม กับ แสตมป์ เป็นคนเดียวกัน ใช้ชื่อ แสตมป์ (slug เดิม)
update public.people set nickname = 'แสตมป์' where slug = 'y2-tam';

-- 3. สมาชิกที่อยู่ในฟอร์มแต่ยังไม่มีรูป แสดงเป็นการ์ดไม่มีรูปไว้ก่อน
insert into public.people (slug, nickname, year, photo) values
  ('y3-fame', 'เฟม', '3', null),
  ('y3-dear', 'เดียร์', '3', null),
  ('y3-phrom', 'พร้อม', '3', null),
  ('y3-sky', 'สกาย', '3', null),
  ('y3-nene', 'เนเน่', '3', null),
  ('y1-title', 'ไตเติ้ล', '1', null)
on conflict (slug) do nothing;

-- 4. ผูกบัญชีของคนกลุ่มนี้กับการ์ด (มีผลเมื่อใส่ข้อมูลสมาชิกไปก่อนแล้ว ถ้ายังไม่ได้ใส่ ไฟล์ข้อมูลสมาชิกจะผูกให้เอง)
update public.members m set person_slug = v.slug
  from (values
    ('y3-fame', 'เฟม', '3'),
    ('y3-dear', 'เดียร์', '3'),
    ('y3-phrom', 'พร้อม', '3'),
    ('y3-sky', 'สกาย', '3'),
    ('y3-nene', 'เนเน่', '3'),
    ('y1-title', 'ไตเติ้ล', '1'),
    ('y2-tam', 'แสตมป์', '2')
  ) as v (slug, nickname, year)
 where m.nickname = v.nickname and m.year = v.year and m.person_slug is null;
