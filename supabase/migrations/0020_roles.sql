-- Role และสิทธิ์ (RBAC) ขั้นแรก
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้
--
-- แนวคิด
--   สิทธิ์ (permission) กำหนดในโค้ด รายการเดียวกับ lib/permissions.ts และ constraint roles_perms_known ด้านล่าง
--   role อยู่ในตารางนี้ กรรมการสร้างและเพิ่มสมาชิกเข้า role ได้
--   กรรมการ (members.role = 'committee') มีทุกสิทธิ์เหมือนเดิม ไม่ต้องอยู่ใน role ไหน
--   is_committee() และกฎของตารางเดิมทุกข้อไม่เปลี่ยน ส่วนไหนจะแบ่งสิทธิ์ให้คนอื่น ค่อยเปลี่ยนกฎของส่วนนั้นเป็น has_perm(...)
--
-- สิทธิ์ที่มีตอนนี้
--   tab.manage  เข้าหน้าจัดการแล็บ (/manage) และเห็นไอคอนในแถบเมนู
--
-- เพิ่มสิทธิ์ใหม่: แก้ constraint roles_perms_known ใน migration ใหม่ และเพิ่มใน lib/permissions.ts พร้อมกัน

create table if not exists public.roles (
  key         text primary key check (key ~ '^[a-z][a-z0-9-]{1,40}$'),
  name        text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300),
  perms       text[] not null default '{}',
  created_at  timestamptz not null default now()
);
alter table public.roles drop constraint if exists roles_perms_known;
alter table public.roles add constraint roles_perms_known
  check (perms <@ array['tab.manage']::text[]);

-- สมาชิกกับ role ผูกด้วย people.id ตามกฎคีย์ของสมาชิก (0015)
create table if not exists public.member_roles (
  person_id  bigint not null references public.people (id) on delete cascade,
  role_key   text   not null references public.roles (key) on delete cascade,
  granted_by bigint references public.people (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (person_id, role_key)
);

-- ผู้ให้ role ใส่เองจากคนที่เข้าสู่ระบบ ส่งค่ามาเองไม่ได้
create or replace function public.member_roles_stamp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.granted_by := public.my_person_id();
  new.granted_at := now();
  return new;
end;
$$;
drop trigger if exists member_roles_stamp on public.member_roles;
create trigger member_roles_stamp before insert or update on public.member_roles
  for each row execute function public.member_roles_stamp();

alter table public.roles enable row level security;
alter table public.member_roles enable row level security;

-- สมาชิกอ่านได้ว่ามี role อะไรและใครอยู่ role ไหน กรรมการเท่านั้นที่แก้ได้
drop policy if exists "members read roles" on public.roles;
create policy "members read roles" on public.roles for select to authenticated using (public.is_member());
drop policy if exists "committee writes roles" on public.roles;
create policy "committee writes roles" on public.roles for all to authenticated
  using (public.is_committee()) with check (public.is_committee());

drop policy if exists "members read member roles" on public.member_roles;
create policy "members read member roles" on public.member_roles for select to authenticated using (public.is_member());
drop policy if exists "committee writes member roles" on public.member_roles;
create policy "committee writes member roles" on public.member_roles for all to authenticated
  using (public.is_committee()) with check (public.is_committee());

-- สิทธิ์ทั้งหมดของคนที่เข้าสู่ระบบ กรรมการได้ 'all'
create or replace function public.my_perms()
returns text[] language sql stable security definer set search_path = '' as $$
  select case
    when public.is_committee() then array['all']
    else coalesce((
      select array_agg(distinct p order by p)
        from public.member_roles mr
        join public.roles r on r.key = mr.role_key
        cross join unnest(r.perms) p
       where mr.person_id = public.my_person_id()
    ), '{}')
  end;
$$;

-- ใช้ในกฎของตารางเมื่อย้ายส่วนไหนมาใช้สิทธิ์ เช่น using (public.has_perm('events.manage'))
create or replace function public.has_perm(p_perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_committee() or exists (
    select 1
      from public.member_roles mr
      join public.roles r on r.key = mr.role_key
     where mr.person_id = public.my_person_id()
       and p_perm = any (r.perms)
  );
$$;

revoke all on function public.my_perms() from public, anon;
revoke all on function public.has_perm(text) from public, anon;
grant execute on function public.my_perms() to authenticated;
grant execute on function public.has_perm(text) to authenticated;

-- ลองให้สิทธิ์ก่อนมีหน้าจัดการ role (แก้ชื่อเล่นแล้วรันเฉพาะสองคำสั่งนี้)
--   insert into public.roles (key, name, perms) values ('manage-viewer', 'เข้าหน้าจัดการ', array['tab.manage']) on conflict do nothing;
--   insert into public.member_roles (person_id, role_key)
--     select id, 'manage-viewer' from public.people where nickname = 'ชื่อเล่น';
