-- ผังห้องปฏิบัติการ 3 มิติ หลายแบบ และเลือกแบบที่เป็นผังปัจจุบัน (25 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0026 และ 0031 ก่อน
--
-- กรรมการ (รวมบัญชีของแล็บ ซึ่งอยู่ใน role กรรมการจาก 0031) เห็นและแก้ได้ทุกผัง
-- สมาชิกคนอื่นอ่านได้เฉพาะผังที่ is_current แบบร่างจึงไม่หลุดแม้เรียก API ตรง
-- ข้อมูลผังจริงไม่อยู่ในไฟล์นี้ เพราะ repo ที่ deploy เปิดสาธารณะ (เหตุผลเดียวกับผังห้อง 503 ใน 0027)
-- items = { "<รหัสชิ้น>": { t: ชนิด, x, z: เมตร, r: องศา, w, d: เมตร } } ชนิดอยู่ใน lib/lab-format.ts

create table if not exists public.lab_layouts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  items      jsonb not null default '{}'
             check (jsonb_typeof(items) = 'object' and octet_length(items::text) <= 200000),
  is_current boolean not null default false,
  updated_by bigint references public.people (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- ผังปัจจุบันมีได้แบบเดียว
create unique index if not exists lab_layouts_one_current on public.lab_layouts (is_current) where is_current;

alter table public.lab_layouts enable row level security;

drop policy if exists "members read current layout" on public.lab_layouts;
create policy "members read current layout" on public.lab_layouts
  for select to authenticated
  using (public.is_committee() or (is_current and public.is_member()));
drop policy if exists "committee adds layouts" on public.lab_layouts;
create policy "committee adds layouts" on public.lab_layouts
  for insert to authenticated with check (public.is_committee());
drop policy if exists "committee edits layouts" on public.lab_layouts;
create policy "committee edits layouts" on public.lab_layouts
  for update to authenticated using (public.is_committee()) with check (public.is_committee());
-- ลบผังปัจจุบันไม่ได้ ต้องตั้งแบบอื่นเป็นปัจจุบันก่อน สมาชิกจะได้ไม่เจอหน้าว่าง
drop policy if exists "committee deletes layouts" on public.lab_layouts;
create policy "committee deletes layouts" on public.lab_layouts
  for delete to authenticated using (public.is_committee() and not is_current);

revoke all on public.lab_layouts from anon;
grant select, insert, update, delete on public.lab_layouts to authenticated;

-- แก้เฉพาะชิ้นที่ส่งมา ค่า null = ลบชิ้นนั้น กรรมการสองคนแก้คนละชิ้นพร้อมกันจึงไม่ทับกัน
create or replace function public.lab_layout_patch(p_id uuid, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  update public.lab_layouts
     set items = jsonb_strip_nulls(items || p_items),
         updated_by = public.my_person_id(),
         updated_at = now()
   where id = p_id;
  if not found then
    raise exception 'ไม่พบผังนี้ หรือไม่มีสิทธิ์แก้';
  end if;
end;
$$;

create or replace function public.lab_layout_set_current(p_id uuid)
returns void language plpgsql set search_path = '' as $$
begin
  update public.lab_layouts set is_current = false where is_current and id <> p_id;
  update public.lab_layouts set is_current = true where id = p_id;
  if not found then
    raise exception 'ไม่พบผังนี้ หรือไม่มีสิทธิ์แก้';
  end if;
end;
$$;

revoke all on function public.lab_layout_patch(uuid, jsonb) from public, anon;
revoke all on function public.lab_layout_set_current(uuid) from public, anon;
grant execute on function public.lab_layout_patch(uuid, jsonb) to authenticated;
grant execute on function public.lab_layout_set_current(uuid) to authenticated;

-- เพิ่มในรายการฟีเจอร์ของเว็บ (0026) ถ้ายังไม่มี
insert into public.web_features (title, detail, status, href)
select 'ผังห้องปฏิบัติการ 3 มิติ', 'ดูห้องแบบ 3 มิติ มองจากบน หรือเดินในห้อง กรรมการจัดผังได้หลายแบบและเลือกแบบที่ใช้จริง', 'live', '/inventory/lab'
where not exists (select 1 from public.web_features where href = '/inventory/lab');
