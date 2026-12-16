-- ตัวเลือกของอีเวนต์ที่รับเฉพาะนักศึกษา KMITL: ส่งได้ครั้งเดียว และแก้ไขคำตอบได้
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0016 ถึง 0018 ก่อน
--
-- one_per_account  บัญชีละหนึ่งใบ (เดิม 0017 บังคับทุกอีเวนต์ที่รับเฉพาะ KMITL ตอนนี้เลือกได้ อีเวนต์เดิมยังเปิดไว้)
-- allow_edit       ผู้สมัครกลับมาแก้คำตอบของตัวเองได้จนกว่าจะปิดรับ ใช้ได้เมื่อเปิด one_per_account เท่านั้น
-- ลำดับการพึ่งกัน: kmitl_only > one_per_account > allow_edit

alter table public.open_events add column if not exists one_per_account boolean not null default false;
alter table public.open_events add column if not exists allow_edit boolean not null default false;
alter table public.open_events drop constraint if exists open_events_options_order;
alter table public.open_events add constraint open_events_options_order check (
  (not one_per_account or kmitl_only) and (not allow_edit or one_per_account)
);

-- อีเวนต์ที่รับเฉพาะ KMITL อยู่แล้วคงพฤติกรรมเดิม (ส่งได้ครั้งเดียว)
update public.open_events set one_per_account = true
 where kmitl_only and not one_per_account
   and not exists (select 1 from public.event_responses r
                    where r.event_id = open_events.id and r.email is not null
                    group by r.email having count(*) > 1);

-- 0017 กันซ้ำด้วยอีเมลทุกอีเวนต์ ตอนนี้กันเฉพาะใบที่ส่งตอนเปิดส่งได้ครั้งเดียว (one_key = อีเมล)
drop index if exists public.event_responses_one_per_email;
alter table public.event_responses add column if not exists one_key text;
alter table public.event_responses add column if not exists updated_at timestamptz;
update public.event_responses r set one_key = r.email
  from public.open_events e
 where e.id = r.event_id and e.one_per_account and r.one_key is null and r.email is not null;
create unique index if not exists event_responses_one_key
  on public.event_responses (event_id, one_key) where one_key is not null;

-- ใบสมัครของตัวเองในอีเวนต์นี้ (ต้องเข้าสู่ระบบด้วยบัญชี KMITL)
-- คืนคำตอบเฉพาะอีเวนต์ที่แก้ไขได้ อีเวนต์อื่นคืนแค่ว่าเคยส่งแล้ว
create or replace function public.my_event_response(p_event uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'submitted', true,
           'answers', case when e.allow_edit then r.answers end,
           'created_at', r.created_at,
           'updated_at', r.updated_at)
    from public.event_responses r
    join public.open_events e on e.id = r.event_id
   where r.event_id = p_event and e.is_public and e.kmitl_only
     and r.email = public.my_kmitl_email()
   order by r.created_at desc
   limit 1;
$$;
grant execute on function public.my_event_response(uuid) to authenticated;

create or replace function public.submit_event_response(p_event uuid, p_answers jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  ev public.open_events;
  f jsonb;
  v jsonb;
  s text;
  who text;
  mine uuid;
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
    if ev.one_per_account then
      select id into mine from public.event_responses where event_id = p_event and one_key = who;
      if mine is not null and not ev.allow_edit then
        raise exception 'บัญชีนี้ส่งใบสมัครของอีเวนต์นี้แล้ว' using hint = 'duplicate';
      end if;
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

  -- แก้ใบเดิม
  if mine is not null then
    update public.event_responses set answers = p_answers, updated_at = now() where id = mine;
    return mine;
  end if;

  if (select count(*) from public.event_responses where event_id = p_event) >= 5000 then
    raise exception 'อีเวนต์นี้รับใบสมัครครบจำนวนแล้ว' using hint = 'full';
  end if;

  insert into public.event_responses (event_id, answers, email, one_key)
  values (p_event, p_answers, who, case when ev.one_per_account then who end)
  returning id into new_id;
  return new_id;
exception
  when unique_violation then
    raise exception 'บัญชีนี้ส่งใบสมัครของอีเวนต์นี้แล้ว' using hint = 'duplicate';
end;
$$;
grant execute on function public.submit_event_response(uuid, jsonb) to anon, authenticated;
