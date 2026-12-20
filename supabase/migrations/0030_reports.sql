-- แจ้งปัญหาการใช้เว็บและข้อเสนอแนะ (Pentor สั่ง 20 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0027 ก่อน (ใช้ฟังก์ชัน media_urls_ok)
--
-- สมาชิกแจ้งปัญหาที่เจอหรือเสนอสิ่งที่อยากให้เว็บทำ ที่หน้า /report
-- สมาชิกทุกคนเห็นทุกรายการ จะได้รู้ว่าเรื่องไหนมีคนแจ้งแล้วและแก้ถึงไหน ไม่ต้องแจ้งซ้ำ
-- กรรมการเปลี่ยนสถานะและตอบได้ คนแจ้งลบรายการของตัวเองได้ตราบที่ยังไม่มีใครรับเรื่อง
-- agent = ชนิดเบราว์เซอร์และขนาดจอ เว็บแนบให้เองตอนส่ง ใช้หาสาเหตุ

create table if not exists public.reports (
  id         bigint generated always as identity primary key,
  person_id  bigint references public.people (id) on delete set null,
  kind       text not null default 'bug' check (kind in ('bug', 'idea')),
  page       text not null default '' check (char_length(page) <= 200),
  detail     text not null check (char_length(btrim(detail)) between 5 and 2000),
  photos     text[] not null default '{}' check (cardinality(photos) <= 3 and public.media_urls_ok(photos)),
  agent      text not null default '' check (char_length(agent) <= 300),
  status     text not null default 'open' check (status in ('open', 'doing', 'done', 'wontfix')),
  reply      text not null default '' check (char_length(reply) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at  timestamptz
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;

drop policy if exists "members read reports" on public.reports;
create policy "members read reports" on public.reports
  for select to authenticated using (public.is_member());
-- แจ้งได้เฉพาะในชื่อตัวเอง และตั้งสถานะหรือคำตอบเองไม่ได้
drop policy if exists "members add reports" on public.reports;
create policy "members add reports" on public.reports
  for insert to authenticated
  with check (public.is_member() and person_id = public.my_person_id()
              and status = 'open' and reply = '' and closed_at is null);
drop policy if exists "committee updates reports" on public.reports;
create policy "committee updates reports" on public.reports
  for update to authenticated
  using (public.is_committee()) with check (public.is_committee());
drop policy if exists "owner or committee deletes reports" on public.reports;
create policy "owner or committee deletes reports" on public.reports
  for delete to authenticated
  using (public.is_committee() or (person_id = public.my_person_id() and status = 'open'));

revoke all on public.reports from anon;
grant select, insert, update, delete on public.reports to authenticated;

-- เพิ่มในรายการฟีเจอร์ของเว็บ (0026) ถ้ายังไม่มี
insert into public.web_features (title, detail, status, href)
select 'แจ้งปัญหาและข้อเสนอแนะ', 'แจ้งปัญหาที่เจอในเว็บ หรือเสนอสิ่งที่อยากให้เว็บทำ ทุกคนเห็นว่าเรื่องไหนแก้ถึงไหนแล้ว', 'live', '/report'
where not exists (select 1 from public.web_features where href = '/report');
