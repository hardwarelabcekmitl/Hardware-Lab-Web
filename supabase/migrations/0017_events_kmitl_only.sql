-- อีเวนต์ที่รับเฉพาะนักศึกษา KMITL: ผู้สมัครต้องเข้าสู่ระบบด้วย Google บัญชี @kmitl.ac.th ก่อนส่งใบสมัคร
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0016 ก่อน
--
-- ผู้สมัครไม่จำเป็นต้องเป็นสมาชิกแล็บ จึงมีบัญชีเข้าสู่ระบบได้โดยไม่มีแถวในตาราง members
-- บัญชีแบบนี้ไม่ได้สิทธิ์อ่านข้อมูลของแล็บเพิ่ม เพราะกฎของทุกตารางเช็ก is_member() หรือ is_committee() อยู่แล้ว
-- อีเวนต์แบบนี้เก็บอีเมลของผู้สมัคร และสมัครได้บัญชีละหนึ่งใบ

alter table public.open_events add column if not exists kmitl_only boolean not null default false;
alter table public.event_responses add column if not exists email text;
create unique index if not exists event_responses_one_per_email
  on public.event_responses (event_id, email) where email is not null;

-- อีเมล @kmitl.ac.th ของคนที่เข้าสู่ระบบอยู่ ไม่ใช่ก็คืนค่าว่าง
create or replace function public.my_kmitl_email()
returns text language sql stable security definer set search_path = '' as $$
  select e from (select lower(auth.jwt() ->> 'email') as e) x
   where e like '%@kmitl.ac.th';
$$;

-- อัปโหลดไฟล์ได้เมื่ออีเวนต์ยังรับ และถ้ารับเฉพาะ KMITL ต้องเข้าสู่ระบบด้วยบัญชี KMITL
create or replace function public.event_accepting(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.open_events
     where id = p_event and is_public and accepting
       and (closes_at is null or closes_at > now())
       and (not kmitl_only or public.my_kmitl_email() is not null)
  );
$$;

create or replace function public.submit_event_response(p_event uuid, p_answers jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  ev public.open_events;
  f jsonb;
  v jsonb;
  s text;
  who text;
  new_id uuid;
begin
  select * into ev from public.open_events where id = p_event;
  if not found or not ev.is_public then
    raise exception 'ไม่พบอีเวนต์นี้' using errcode = 'P0002';
  end if;
  if not ev.accepting or (ev.closes_at is not null and ev.closes_at <= now()) then
    raise exception 'ปิดรับสมัครแล้ว' using errcode = 'P0001', hint = 'closed';
  end if;
  if ev.kmitl_only then
    who := public.my_kmitl_email();
    if who is null then
      raise exception 'อีเวนต์นี้รับเฉพาะนักศึกษา KMITL เข้าสู่ระบบด้วยบัญชี @kmitl.ac.th ก่อนส่ง' using hint = 'signin';
    end if;
    if exists (select 1 from public.event_responses where event_id = p_event and email = who) then
      raise exception 'บัญชีนี้ส่งใบสมัครของอีเวนต์นี้แล้ว' using hint = 'duplicate';
    end if;
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 100000 then
    raise exception 'ข้อมูลใบสมัครไม่ถูกต้อง' using hint = 'invalid';
  end if;
  if exists (
    select 1 from jsonb_object_keys(p_answers) k
     where not exists (select 1 from jsonb_array_elements(ev.fields) x where x ->> 'id' = k)
  ) then
    raise exception 'ข้อมูลใบสมัครไม่ถูกต้อง' using hint = 'invalid';
  end if;

  for f in select * from jsonb_array_elements(ev.fields) loop
    v := p_answers -> (f ->> 'id');
    if v is null or jsonb_typeof(v) = 'null'
       or (jsonb_typeof(v) = 'string' and btrim(v #>> '{}') = '') then
      if coalesce((f ->> 'required')::boolean, false) then
        raise exception 'ยังไม่ได้กรอก %', f ->> 'label' using hint = 'required:' || (f ->> 'id');
      end if;
      continue;
    end if;
    case f ->> 'type'
      when 'short', 'long', 'choice' then
        if jsonb_typeof(v) <> 'string' then
          raise exception 'คำตอบของ % ไม่ถูกต้อง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
        s := v #>> '{}';
        if (f ->> 'type' = 'short' and char_length(s) > 300)
           or (f ->> 'type' = 'long' and char_length(s) > 5000) then
          raise exception 'คำตอบของ % ยาวเกินไป', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
        if f ->> 'type' = 'choice' and not (coalesce(f -> 'options', '[]'::jsonb) ? s) then
          raise exception 'ตัวเลือกของ % ไม่ถูกต้อง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
      when 'image', 'file' then
        s := v ->> 'path';
        if jsonb_typeof(v) <> 'object' or s is null
           or s !~ ('^' || p_event::text || '/[0-9a-f-]{36}\.[a-z0-9]{2,5}$')
           or char_length(coalesce(v ->> 'name', '')) > 200
           or not exists (select 1 from storage.objects o where o.bucket_id = 'applications' and o.name = s)
        then
          raise exception 'ไฟล์ของ % ไม่ถูกต้อง อัปโหลดใหม่อีกครั้ง', f ->> 'label' using hint = 'invalid:' || (f ->> 'id');
        end if;
      else
        raise exception 'ฟอร์มไม่ถูกต้อง' using hint = 'invalid';
    end case;
  end loop;

  if (select count(*) from public.event_responses where event_id = p_event) >= 5000 then
    raise exception 'อีเวนต์นี้รับใบสมัครครบจำนวนแล้ว' using hint = 'full';
  end if;

  insert into public.event_responses (event_id, answers, email) values (p_event, p_answers, who)
  returning id into new_id;
  return new_id;
exception
  when unique_violation then
    raise exception 'บัญชีนี้ส่งใบสมัครของอีเวนต์นี้แล้ว' using hint = 'duplicate';
end;
$$;
grant execute on function public.submit_event_response(uuid, jsonb) to anon, authenticated;
