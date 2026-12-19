-- ทะเบียนอุปกรณ์ห้อง 503 การยืมคืน และผังห้อง (Pentor สั่ง 15 ธ.ค. 2569 ย้ายขึ้นโครงเลข id 19 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0023 ก่อน
--
-- ที่มา: ตารางและฟังก์ชันชุดนี้ถูกสร้างตรงในฐานข้อมูลจริงเมื่อ 15 ถึง 16 ธ.ค. 2569 โดยไม่มีไฟล์ใน repo
-- แล้ว 0015_person_ids.sql ย้ายคีย์ของตารางยืมคืนจาก slug เป็นเลข people.id ให้ ไฟล์นี้คือรูปปัจจุบันทั้งชุด
-- บนฐานข้อมูลจริง: ตารางมีอยู่แล้วจึงไม่ถูกแตะ สิ่งที่เปลี่ยนคือ (1) สิทธิ์ใหม่ inventory.manage แทนการเช็กกรรมการ
--   ของทะเบียน ตำแหน่ง และค่าตั้ง (2) ข้อความแจ้งข้อผิดพลาดในฟังก์ชัน loan_* ใช้คำชุดใหม่ (อนุมัติ ยืมต่อ เกินกำหนด)
-- บนฐานข้อมูลใหม่: สร้างทุกอย่างให้ครบ
--
-- กติกาที่ Pentor ตัดสิน
-- - สมาชิกที่มีสิทธิ์เข้าห้อง 503 เป็นคนอนุมัติคำขอยืม รับคืน และบันทึกให้ผู้ที่ไม่ใช่สมาชิก ตอนนี้ทุกคนมีสิทธิ์ กรรมการปรับรายคนได้
-- - ทุกคำขอต้องมีสมาชิกอีกคนอนุมัติตอนส่งมอบ อนุมัติคำขอของตัวเองไม่ได้ แนบรูปสภาพอุปกรณ์ได้ทั้งตอนยืมและตอนคืน
-- - ผู้ที่ไม่ใช่สมาชิก: เก็บชื่อ รหัสนักศึกษา ช่องทางติดต่อ และต้องรับบัตรนักศึกษาไว้เป็นประกัน
-- - วัสดุสิ้นเปลืองใช้คำว่า "เบิก" ไม่ต้องคืน จำนวนในทะเบียนลดเมื่ออนุมัติ
-- - ยืมได้นานสุด 3 วัน ยืมต่อได้ ตัวเลขทั้งสองปรับได้ (ตาราง lab_settings key 'loans')
-- - อุปกรณ์แต่ละชิ้นตั้งได้ว่าใช้ในห้องเท่านั้น และผู้ที่ไม่ใช่สมาชิกยืมได้หรือไม่
-- - ผังห้อง 503 เก็บเป็นเอกสารเดียวใน lab_settings key 'room503' ไม่อยู่ในโค้ด เพราะ repo ที่ deploy เปิดสาธารณะ
-- ตารางยืมคืนเขียนได้ผ่านฟังก์ชันในไฟล์นี้เท่านั้น ไม่เปิดให้เขียนตรง เพื่อให้กติกาอยู่ที่เดียว

-- ── สิทธิ์ใหม่ inventory.manage ───────────────────────────
-- รายการต้องตรงกับ PERMS ใน lib/permissions.ts (รายการจาก 0025 บวก inventory.manage)
alter table public.roles drop constraint if exists roles_perms_known;
alter table public.roles add constraint roles_perms_known check (
  (key = 'committee' and perms = array['all']::text[])
  or (key <> 'committee' and perms <@ array['tab.manage', 'events.manage', 'posts.manage', 'members.manage',
                                            'reviews.all', 'catalog.edit', 'grades.view', 'export',
                                            'games.manage', 'inventory.manage']::text[])
);

-- ───────────────────────────────────────────────────────────
-- 1. สิทธิ์เข้าห้อง 503 และการระงับสิทธิ์ยืม รายสมาชิก
-- ───────────────────────────────────────────────────────────
alter table public.members add column if not exists room_access boolean not null default true;
alter table public.members add column if not exists loan_blocked boolean not null default false;

create or replace function public.has_room_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members
     where email = lower(auth.jwt() ->> 'email') and (room_access or role = 'committee')
  );
$$;

create or replace function public.admin_set_room(p_student_id text, p_room_access boolean, p_loan_blocked boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  update public.members
     set room_access = coalesce(p_room_access, true), loan_blocked = coalesce(p_loan_blocked, false)
   where student_id = p_student_id;
  if not found then raise exception 'ไม่พบสมาชิกคนนี้'; end if;
end;
$$;
revoke all on function public.admin_set_room(text, boolean, boolean) from public, anon;
grant execute on function public.admin_set_room(text, boolean, boolean) to authenticated;

-- ───────────────────────────────────────────────────────────
-- 2. ค่าที่กรรมการปรับได้: จำนวนวันที่ยืมได้ต่อครั้ง และจำนวนครั้งที่ยืมต่อได้
--    value ของ key 'loans': { "loan_days": 3, "max_renewals": 2 }
-- ───────────────────────────────────────────────────────────
create table if not exists public.lab_settings (
  key        text primary key,
  value      jsonb not null check (jsonb_typeof(value) = 'object'),
  updated_by text,
  updated_at timestamptz not null default now()
);
-- key ที่รับ: loans = เงื่อนไขการยืม, room503 = ผังห้อง { "current": [...], "plan": [...] } (ของแต่ละชิ้น: id, type, name, code, x, y, w, h, note หน่วยเซนติเมตร)
alter table public.lab_settings drop constraint if exists lab_settings_key_check;
alter table public.lab_settings add constraint lab_settings_key_check check (key in ('loans', 'room503'));
alter table public.lab_settings drop constraint if exists lab_settings_value_size;
alter table public.lab_settings add constraint lab_settings_value_size check (octet_length(value::text) <= 200000);
alter table public.lab_settings enable row level security;
drop policy if exists "members read settings" on public.lab_settings;
create policy "members read settings" on public.lab_settings for select to authenticated using (public.is_member());
drop policy if exists "committee adds settings" on public.lab_settings;
create policy "committee adds settings" on public.lab_settings for insert to authenticated with check (public.has_perm('inventory.manage'));
drop policy if exists "committee edits settings" on public.lab_settings;
create policy "committee edits settings" on public.lab_settings for update to authenticated
  using (public.has_perm('inventory.manage')) with check (public.has_perm('inventory.manage'));
revoke all on public.lab_settings from anon;
grant select, insert, update on public.lab_settings to authenticated;

-- อ่านค่าตัวเลขของการยืม ถ้ายังไม่ได้ตั้งหรืออยู่นอกช่วง ใช้ค่าตั้งต้น
create or replace function public.loan_setting(p_name text, p_default int, p_min int, p_max int)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case when value ->> p_name ~ '^[0-9]{1,4}$' and (value ->> p_name)::int between p_min and p_max
                 then (value ->> p_name)::int end
       from public.lab_settings where key = 'loans'),
    p_default);
$$;

-- ลิงก์รูปต้องอยู่ในที่เก็บรูปของแล็บ และไม่เกิน 3 รูป
create or replace function public.media_urls_ok(p text[])
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(cardinality(p), 0) <= 3
     and not exists (
       select 1 from unnest(coalesce(p, '{}')) u
        where u !~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/[A-Za-z0-9/_.-]+$'
     );
$$;

-- ───────────────────────────────────────────────────────────
-- 3. ตำแหน่งจัดเก็บ: ตู้ ชั้น ช่อง รหัสเป็นข้อความที่แล็บตั้งเอง (รูปแบบของรหัสกรรมการเป็นคนออกแบบ)
--    parent ใช้บอกว่าชั้นนี้อยู่ในตู้ไหน
-- ───────────────────────────────────────────────────────────
create table if not exists public.inv_locations (
  code       text primary key check (code ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,23}$'),
  name       text not null default '' check (char_length(name) <= 80),
  parent     text references public.inv_locations (code) on update cascade on delete set null,
  note       text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

-- ───────────────────────────────────────────────────────────
-- 4. ทะเบียนอุปกรณ์
--    kind: tool = ยืมแล้วต้องคืน, consumable = วัสดุสิ้นเปลือง เบิกแล้วไม่ต้องคืน
--    qty: tool = จำนวนที่แล็บมีทั้งหมด (รวมที่ถูกยืมอยู่), consumable = จำนวนคงเหลือ
--    status: ok ใช้ได้, repair ส่งซ่อม (ยืมไม่ได้), retired เลิกใช้ (ไม่แสดงในรายการ)
-- ───────────────────────────────────────────────────────────
create table if not exists public.inv_items (
  id           bigint generated always as identity primary key,
  code         text unique check (code is null or code ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,31}$'),
  name         text not null check (char_length(btrim(name)) between 1 and 120),
  category     text not null default '' check (char_length(category) <= 40),
  kind         text not null default 'tool' check (kind in ('tool', 'consumable')),
  qty          int not null default 1 check (qty between 0 and 100000),
  unit         text not null default 'ชิ้น' check (char_length(unit) between 1 and 12),
  location     text references public.inv_locations (code) on update cascade on delete set null,
  status       text not null default 'ok' check (status in ('ok', 'repair', 'retired')),
  outsiders_ok boolean not null default true,    -- ผู้ที่ไม่ใช่สมาชิกยืมได้
  in_room_only boolean not null default false,   -- ใช้ได้ในห้องเท่านั้น ยืมออกไม่ได้
  note         text not null default '' check (char_length(note) <= 300),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists inv_items_location_idx on public.inv_items (location);

alter table public.inv_locations enable row level security;
alter table public.inv_items enable row level security;
drop policy if exists "members read locations" on public.inv_locations;
create policy "members read locations" on public.inv_locations for select to authenticated using (public.is_member());
drop policy if exists "committee writes locations" on public.inv_locations;
create policy "committee writes locations" on public.inv_locations for all to authenticated
  using (public.has_perm('inventory.manage')) with check (public.has_perm('inventory.manage'));
drop policy if exists "members read items" on public.inv_items;
create policy "members read items" on public.inv_items for select to authenticated using (public.is_member());
drop policy if exists "committee writes items" on public.inv_items;
create policy "committee writes items" on public.inv_items for all to authenticated
  using (public.has_perm('inventory.manage')) with check (public.has_perm('inventory.manage'));
revoke all on public.inv_locations, public.inv_items from anon;
grant select, insert, update, delete on public.inv_locations, public.inv_items to authenticated;

-- ───────────────────────────────────────────────────────────
-- 5. การยืมและการเบิก
--    status: requested รออนุมัติ, out กำลังถูกยืม, issued เบิกแล้ว (วัสดุสิ้นเปลือง จบที่นี่),
--            returned คืนแล้ว, rejected ไม่ให้ยืม, cancelled ผู้ขอยกเลิก
--    ผู้ยืมเป็นสมาชิก (borrower_id) หรือผู้ที่ไม่ใช่สมาชิก (ext_*) อย่างใดอย่างหนึ่ง
-- ───────────────────────────────────────────────────────────
create table if not exists public.inv_loans (
  id             bigint generated always as identity primary key,
  item_id        bigint not null references public.inv_items (id) on delete restrict,
  kind           text not null check (kind in ('borrow', 'issue')),
  qty            int not null check (qty between 1 and 100000),
  borrower_id    bigint references public.people (id) on delete set null,
  ext_name       text check (ext_name is null or char_length(ext_name) between 2 and 80),
  ext_student_id text check (ext_student_id is null or ext_student_id ~ '^[0-9]{8}$'),
  ext_contact    text check (ext_contact is null or char_length(ext_contact) between 3 and 120),
  ext_card_held  boolean not null default false,
  project_id     bigint references public.projects (id) on delete set null,
  purpose        text not null default '' check (char_length(purpose) <= 300),
  status         text not null default 'requested'
                   check (status in ('requested', 'out', 'issued', 'returned', 'rejected', 'cancelled')),
  requested_by   bigint references public.people (id) on delete set null,   -- คนที่สร้างรายการ
  requested_at   timestamptz not null default now(),
  approved_by    bigint references public.people (id) on delete set null,   -- คนที่อนุมัติหรือไม่อนุมัติ
  approved_at    timestamptz,
  decision_note  text not null default '' check (char_length(decision_note) <= 300),
  out_photos     text[] not null default '{}' check (public.media_urls_ok(out_photos)),
  due_at         timestamptz,
  renewals       int not null default 0,
  returned_at    timestamptz,
  received_by    bigint references public.people (id) on delete set null,   -- คนที่รับคืน
  return_qty     int,
  return_state   text check (return_state is null or return_state in ('ok', 'damaged', 'lost')),
  return_note    text not null default '' check (char_length(return_note) <= 300),
  return_photos  text[] not null default '{}' check (public.media_urls_ok(return_photos))
);
create index if not exists inv_loans_item_idx on public.inv_loans (item_id, status);
create index if not exists inv_loans_borrower_idx on public.inv_loans (borrower_id, status);

alter table public.inv_loans enable row level security;
-- ผู้ยืมเห็นของตัวเอง คนที่มีสิทธิ์เข้าห้องและกรรมการเห็นทั้งหมด (รวมข้อมูลของผู้ที่ไม่ใช่สมาชิก)
drop policy if exists "read loans" on public.inv_loans;
create policy "read loans" on public.inv_loans for select to authenticated
  using (borrower_id = public.my_person_id() or public.has_room_access() or public.is_committee());
revoke all on public.inv_loans from anon;
revoke insert, update, delete on public.inv_loans from authenticated;
grant select on public.inv_loans to authenticated;

-- จำนวนที่ยืมหรือเบิกได้ตอนนี้
create or replace function public.inv_available(p_item bigint)
returns int language sql stable security definer set search_path = '' as $$
  select case when i.kind = 'consumable' then i.qty
              else i.qty - coalesce((select sum(l.qty) from public.inv_loans l
                                      where l.item_id = i.id and l.status = 'out'), 0)::int end
    from public.inv_items i where i.id = p_item;
$$;

-- ใครถือของอยู่ สมาชิกทุกคนดูได้ ไม่มีข้อมูลของผู้ที่ไม่ใช่สมาชิก (บอกแค่ว่าเป็นผู้ที่ไม่ใช่สมาชิก)
create or replace function public.inv_holders()
returns table (item_id bigint, qty int, borrower_id bigint, external boolean, due_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.item_id, l.qty, l.borrower_id, l.ext_name is not null, l.due_at
    from public.inv_loans l
   where l.status = 'out' and public.is_member();
$$;
revoke all on function public.inv_holders() from public, anon;
grant execute on function public.inv_holders() to authenticated;

-- สมาชิกขอยืมหรือขอเบิกให้ตัวเอง ยังไม่ได้รับอุปกรณ์จนกว่าจะมีคนอนุมัติ
create or replace function public.loan_request(p_item bigint, p_qty int, p_project bigint, p_purpose text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare me bigint := public.my_person_id(); i record; new_id bigint;
begin
  if me is null then raise exception 'บัญชีนี้ยังไม่มีการ์ดสมาชิก'; end if;
  if exists (select 1 from public.members where email = lower(auth.jwt() ->> 'email') and loan_blocked) then
    raise exception 'บัญชีนี้ถูกระงับสิทธิ์ยืมอุปกรณ์ ติดต่อกรรมการแล็บ';
  end if;
  select * into i from public.inv_items where id = p_item;
  if not found or i.status = 'retired' then raise exception 'ไม่พบอุปกรณ์นี้'; end if;
  if i.status <> 'ok' then raise exception 'อุปกรณ์นี้อยู่ระหว่างส่งซ่อม'; end if;
  if i.in_room_only then raise exception 'อุปกรณ์นี้ใช้ได้ในห้องเท่านั้น'; end if;
  if p_qty is null or p_qty < 1 then raise exception 'ใส่จำนวน'; end if;
  if p_qty > public.inv_available(p_item) then raise exception 'จำนวนที่ขอมากกว่าที่มีอยู่'; end if;
  if p_project is not null and not exists (select 1 from public.projects where id = p_project) then
    raise exception 'ไม่พบงานนี้';
  end if;
  insert into public.inv_loans (item_id, kind, qty, borrower_id, project_id, purpose, requested_by)
  values (p_item, case when i.kind = 'tool' then 'borrow' else 'issue' end, p_qty, me, p_project,
          left(btrim(coalesce(p_purpose, '')), 300), me)
  returning id into new_id;
  return new_id;
end;
$$;

-- ผู้ขอยกเลิกคำขอที่ยังไม่มีคนอนุมัติ
create or replace function public.loan_cancel(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.inv_loans set status = 'cancelled'
   where id = p_id and status = 'requested' and borrower_id = public.my_person_id();
  if not found then raise exception 'ยกเลิกได้เฉพาะคำขอของตัวเองที่ยังไม่ได้รับอนุมัติ'; end if;
end;
$$;

-- คนที่มีสิทธิ์เข้าห้องอนุมัติและส่งมอบ หรือปฏิเสธ อนุมัติคำขอของตัวเองไม่ได้
create or replace function public.loan_decide(p_id bigint, p_approve boolean, p_note text, p_photos text[])
returns void language plpgsql security definer set search_path = '' as $$
declare me bigint := public.my_person_id(); l record; i record; n_days int;
begin
  if not public.has_room_access() then raise exception 'ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503'; end if;
  if me is null then raise exception 'บัญชีนี้ยังไม่มีการ์ดสมาชิก ให้กรรมการสร้างการ์ดก่อน'; end if;
  select * into l from public.inv_loans where id = p_id for update;
  if not found or l.status <> 'requested' then raise exception 'คำขอนี้ถูกดำเนินการไปแล้ว'; end if;
  if l.borrower_id = me then raise exception 'อนุมัติคำขอของตัวเองไม่ได้ ต้องให้สมาชิกคนอื่นอนุมัติ'; end if;
  if not p_approve then
    if char_length(btrim(coalesce(p_note, ''))) < 3 then raise exception 'ใส่เหตุผลที่ไม่อนุมัติ'; end if;
    update public.inv_loans
       set status = 'rejected', decision_note = left(btrim(p_note), 300), approved_by = me, approved_at = now()
     where id = p_id;
    return;
  end if;
  if not public.media_urls_ok(p_photos) then raise exception 'รูปต้องอัปโหลดจากหน้านี้ และไม่เกิน 3 รูป'; end if;
  select * into i from public.inv_items where id = l.item_id for update;
  if i.status <> 'ok' then raise exception 'อุปกรณ์นี้ยืมไม่ได้ในตอนนี้'; end if;
  if l.qty > public.inv_available(l.item_id) then raise exception 'จำนวนคงเหลือไม่พอตามที่ขอ'; end if;
  if l.kind = 'issue' then
    update public.inv_items set qty = qty - l.qty, updated_at = now() where id = l.item_id;
    update public.inv_loans
       set status = 'issued', approved_by = me, approved_at = now(),
           decision_note = left(btrim(coalesce(p_note, '')), 300), out_photos = coalesce(p_photos, '{}')
     where id = p_id;
  else
    n_days := public.loan_setting('loan_days', 3, 1, 60);
    update public.inv_loans
       set status = 'out', approved_by = me, approved_at = now(), due_at = now() + make_interval(days => n_days),
           decision_note = left(btrim(coalesce(p_note, '')), 300), out_photos = coalesce(p_photos, '{}')
     where id = p_id;
  end if;
end;
$$;

-- บันทึกการยืมหรือเบิกของผู้ที่ไม่ใช่สมาชิก คนที่มีสิทธิ์เข้าห้องเป็นคนบันทึกและส่งมอบ
create or replace function public.loan_external(
  p_item bigint, p_qty int, p_name text, p_student_id text, p_contact text, p_card_held boolean,
  p_project bigint, p_purpose text, p_photos text[]
) returns bigint language plpgsql security definer set search_path = '' as $$
declare me bigint := public.my_person_id(); i record; new_id bigint; n_days int;
begin
  if not public.has_room_access() then raise exception 'ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503'; end if;
  if me is null then raise exception 'บัญชีนี้ยังไม่มีการ์ดสมาชิก ให้กรรมการสร้างการ์ดก่อน'; end if;
  select * into i from public.inv_items where id = p_item for update;
  if not found or i.status = 'retired' then raise exception 'ไม่พบอุปกรณ์นี้'; end if;
  if i.status <> 'ok' then raise exception 'อุปกรณ์นี้อยู่ระหว่างส่งซ่อม'; end if;
  if i.in_room_only then raise exception 'อุปกรณ์นี้ใช้ได้ในห้องเท่านั้น'; end if;
  if not i.outsiders_ok then raise exception 'อุปกรณ์นี้ให้ยืมเฉพาะสมาชิก'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'ใส่ชื่อผู้ยืม'; end if;
  if coalesce(p_student_id, '') !~ '^[0-9]{8}$' then raise exception 'รหัสนักศึกษาต้องเป็นตัวเลข 8 หลัก'; end if;
  if char_length(btrim(coalesce(p_contact, ''))) < 3 then raise exception 'ใส่ช่องทางติดต่อ'; end if;
  if i.kind = 'tool' and not coalesce(p_card_held, false) then
    raise exception 'ต้องรับบัตรนักศึกษาไว้เป็นประกันก่อนส่งมอบ';
  end if;
  if p_qty is null or p_qty < 1 then raise exception 'ใส่จำนวน'; end if;
  if p_qty > public.inv_available(p_item) then raise exception 'จำนวนคงเหลือไม่พอตามที่ขอ'; end if;
  if not public.media_urls_ok(p_photos) then raise exception 'รูปต้องอัปโหลดจากหน้านี้ และไม่เกิน 3 รูป'; end if;
  if p_project is not null and not exists (select 1 from public.projects where id = p_project) then
    raise exception 'ไม่พบงานนี้';
  end if;
  n_days := public.loan_setting('loan_days', 3, 1, 60);
  insert into public.inv_loans (
    item_id, kind, qty, ext_name, ext_student_id, ext_contact, ext_card_held, project_id, purpose,
    status, requested_by, approved_by, approved_at, out_photos, due_at)
  values (
    p_item, case when i.kind = 'tool' then 'borrow' else 'issue' end, p_qty,
    left(btrim(p_name), 80), p_student_id, left(btrim(p_contact), 120), coalesce(p_card_held, false),
    p_project, left(btrim(coalesce(p_purpose, '')), 300),
    case when i.kind = 'tool' then 'out' else 'issued' end, me, me, now(), coalesce(p_photos, '{}'),
    case when i.kind = 'tool' then now() + make_interval(days => n_days) end)
  returning id into new_id;
  if i.kind = 'consumable' then
    update public.inv_items set qty = qty - p_qty, updated_at = now() where id = p_item;
  end if;
  return new_id;
end;
$$;

-- ยืมต่อ: ผู้ยืมต่อของตัวเองได้ ของผู้ที่ไม่ใช่สมาชิกให้คนที่มีสิทธิ์เข้าห้องต่อให้ ต่อได้เมื่อยังไม่เกินกำหนด
create or replace function public.loan_renew(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare me bigint := public.my_person_id(); l record; n_days int; max_r int;
begin
  select * into l from public.inv_loans where id = p_id for update;
  if not found or l.status <> 'out' then raise exception 'รายการนี้ไม่ได้อยู่ระหว่างยืม'; end if;
  -- เทียบแบบไม่ให้ค่า null หลุดเงื่อนไข: รายการของผู้ที่ไม่ใช่สมาชิกไม่มี borrower_id
  if not (coalesce(l.borrower_id = me, false)
          or (l.ext_name is not null and public.has_room_access())) then
    raise exception 'ยืมต่อได้เฉพาะรายการของตัวเอง';
  end if;
  if l.due_at <= now() then raise exception 'เกินกำหนดคืนแล้ว ยืมต่อไม่ได้ ให้นำอุปกรณ์มาคืน'; end if;
  max_r := public.loan_setting('max_renewals', 2, 0, 20);
  if l.renewals >= max_r then raise exception 'ยืมต่อครบจำนวนครั้งที่กำหนดแล้ว'; end if;
  n_days := public.loan_setting('loan_days', 3, 1, 60);
  update public.inv_loans set due_at = due_at + make_interval(days => n_days), renewals = renewals + 1 where id = p_id;
end;
$$;

-- รับคืน: คนที่มีสิทธิ์เข้าห้องและไม่ใช่ผู้ยืมเอง บันทึกจำนวนที่คืนและสภาพ
-- จำนวนที่ไม่ได้คืนถูกหักออกจากทะเบียน สภาพเป็น lost เมื่อไม่ได้คืนเลย
create or replace function public.loan_return(p_id bigint, p_qty int, p_damaged boolean, p_note text, p_photos text[])
returns void language plpgsql security definer set search_path = '' as $$
declare me bigint := public.my_person_id(); l record; missing int;
begin
  if not public.has_room_access() then raise exception 'ทำได้เฉพาะสมาชิกที่มีสิทธิ์เข้าห้อง 503'; end if;
  if me is null then raise exception 'บัญชีนี้ยังไม่มีการ์ดสมาชิก ให้กรรมการสร้างการ์ดก่อน'; end if;
  select * into l from public.inv_loans where id = p_id for update;
  if not found or l.status <> 'out' then raise exception 'รายการนี้ไม่ได้อยู่ระหว่างยืม'; end if;
  if l.borrower_id = me then raise exception 'รับคืนอุปกรณ์ที่ตัวเองยืมไม่ได้ ต้องให้สมาชิกคนอื่นรับคืน'; end if;
  if p_qty is null or p_qty < 0 or p_qty > l.qty then raise exception 'จำนวนที่คืนไม่ถูกต้อง'; end if;
  missing := l.qty - p_qty;
  if (missing > 0 or coalesce(p_damaged, false)) and char_length(btrim(coalesce(p_note, ''))) < 3 then
    raise exception 'อุปกรณ์คืนไม่ครบหรือชำรุด ต้องเขียนบันทึก';
  end if;
  if not public.media_urls_ok(p_photos) then raise exception 'รูปต้องอัปโหลดจากหน้านี้ และไม่เกิน 3 รูป'; end if;
  update public.inv_loans
     set status = 'returned', returned_at = now(), received_by = me, return_qty = p_qty,
         return_state = case when p_qty = 0 then 'lost' when coalesce(p_damaged, false) then 'damaged' else 'ok' end,
         return_note = left(btrim(coalesce(p_note, '')), 300), return_photos = coalesce(p_photos, '{}')
   where id = p_id;
  if missing > 0 then
    update public.inv_items set qty = greatest(0, qty - missing), updated_at = now() where id = l.item_id;
  end if;
end;
$$;

revoke all on function public.loan_request(bigint, int, bigint, text) from public, anon;
revoke all on function public.loan_cancel(bigint) from public, anon;
revoke all on function public.loan_decide(bigint, boolean, text, text[]) from public, anon;
revoke all on function public.loan_external(bigint, int, text, text, text, boolean, bigint, text, text[]) from public, anon;
revoke all on function public.loan_renew(bigint) from public, anon;
revoke all on function public.loan_return(bigint, int, boolean, text, text[]) from public, anon;
grant execute on function public.loan_request(bigint, int, bigint, text) to authenticated;
grant execute on function public.loan_cancel(bigint) to authenticated;
grant execute on function public.loan_decide(bigint, boolean, text, text[]) to authenticated;
grant execute on function public.loan_external(bigint, int, text, text, text, boolean, bigint, text, text[]) to authenticated;
grant execute on function public.loan_renew(bigint) to authenticated;
grant execute on function public.loan_return(bigint, int, boolean, text, text[]) to authenticated;
