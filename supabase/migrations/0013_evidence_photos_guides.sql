-- รูปเป็นหลักฐานของผลงาน การขอตรวจต่อหน้า การรับรองหลังตรวจต่อหน้า คลังความรู้ (คู่มือ)
-- กรรมการปรับระดับทักษะของสมาชิก และบันทึกของสมาชิกต่อทักษะ
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0012 ก่อน
-- Pentor เลือกเรื่องเหล่านี้ 25 พ.ย. 2569 (แล็บตรวจพื้นฐานทั้งแบบดูต่อหน้าและดูจากงานที่ส่ง)

-- ───────────────────────────────────────────────────────────
-- 1. ผลงานที่ส่งตรวจ: แนบรูปได้ และขอให้ตรวจต่อหน้าได้
--    งานอย่างบัดกรีหรือต่อวงจรไม่มีลิงก์ให้ส่ง จึงให้ส่งรูป (เก็บใน Storage โฟลเดอร์ people/<slug>/evidence/)
--    kind: work = ส่งงาน (ต้องมีลิงก์หรือรูปอย่างน้อยหนึ่งอย่าง), inperson = ขอหรือบันทึกการตรวจต่อหน้า (ไม่ต้องมีทั้งสองอย่าง)
-- ───────────────────────────────────────────────────────────
alter table public.skill_evidence alter column url drop not null;
alter table public.skill_evidence add column if not exists photos text[] not null default '{}';
alter table public.skill_evidence add column if not exists kind text not null default 'work';

alter table public.skill_evidence drop constraint if exists skill_evidence_kind_check;
alter table public.skill_evidence add constraint skill_evidence_kind_check check (kind in ('work', 'inperson'));
alter table public.skill_evidence drop constraint if exists skill_evidence_photos_check;
alter table public.skill_evidence add constraint skill_evidence_photos_check
  check (cardinality(photos) <= 4 and char_length(array_to_string(photos, '')) <= 2000);
alter table public.skill_evidence drop constraint if exists skill_evidence_proof_check;
alter table public.skill_evidence add constraint skill_evidence_proof_check
  check (kind = 'inperson' or url is not null or cardinality(photos) > 0);

-- กรรมการหรือหัวหน้าสายดูสมาชิกทำต่อหน้าแล้วรับรองได้เลย โดยสมาชิกไม่ต้องส่งอะไรก่อน
-- สร้างแถวหลักฐานชนิด inperson แล้วให้ผ่านด้วย review_evidence (ตรวจสิทธิ์ กันรับรองตัวเอง และขยับระดับทักษะที่นั่น)
create or replace function public.certify_in_person(p_person text, p_target text, p_level int, p_note text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  if not public.can_review(p_target) then raise exception 'รับรองได้เฉพาะกรรมการ หรือหัวหน้าสายของหัวข้อนี้'; end if;
  if p_person = public.my_person_slug() then raise exception 'รับรองตัวเองไม่ได้ ต้องให้คนอื่นตรวจ'; end if;
  if p_level not in (2, 3) then raise exception 'ระดับไม่ถูกต้อง'; end if;
  if not exists (select 1 from public.people where slug = p_person and left_at is null) then
    raise exception 'ไม่พบสมาชิกคนนี้';
  end if;
  insert into public.skill_evidence (person_slug, target, level, url, note, kind)
  values (p_person, p_target, p_level, null, '', 'inperson')
  returning id into new_id;
  perform public.review_evidence(new_id, true, p_note);
  return new_id;
end;
$$;
revoke all on function public.certify_in_person(text, text, int, text) from public, anon;
grant execute on function public.certify_in_person(text, text, int, text) to authenticated;

-- ───────────────────────────────────────────────────────────
-- 2. คลังความรู้: วิธีทำ บทเรียนจากงาน และคู่มือแล็บ เขียนเป็นข้อความ สมาชิกทุกคนเขียนได้
--    kind: howto = วิธีทำ, lesson = บทเรียนจากงาน, handbook = คู่มือแล็บ (เขียนได้เฉพาะกรรมการ)
--    audience: members = สมาชิกทุกคนอ่านได้, committee = เฉพาะกรรมการ (คู่มือส่งต่องานของกรรมการ)
--    about: เรื่องที่คู่มือนี้เกี่ยวข้อง 'skill:<รหัส>', 'track:<สาย>' หรือ 'project:<id>' ไม่ใส่ก็ได้
--    ห้องคุยของคู่มือใช้ตาราง notes ที่ target = 'guide:<id>'
-- ───────────────────────────────────────────────────────────
create table if not exists public.guides (
  id          bigint generated always as identity primary key,
  title       text not null check (char_length(title) between 3 and 120),
  kind        text not null default 'howto' check (kind in ('howto', 'lesson', 'handbook')),
  audience    text not null default 'members' check (audience in ('members', 'committee')),
  about       text check (about is null or about ~ '^(skill:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}|project:[0-9]{1,9})$'),
  summary     text not null default '' check (char_length(summary) <= 200),
  body        text not null default '' check (char_length(body) <= 20000),
  author_slug text references public.people (slug) on update cascade on delete set null,
  updated_by  text references public.people (slug) on update cascade on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists guides_about_idx on public.guides (about);

-- ผู้เขียนและเวลา ตั้งจากฝั่งฐานข้อมูล แก้ทีหลังก็เปลี่ยนผู้เขียนเดิมไม่ได้
create or replace function public.guides_stamp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.author_slug := public.my_person_slug();
    new.created_at := now();
  else
    new.author_slug := old.author_slug;
    new.created_at := old.created_at;
  end if;
  new.updated_by := public.my_person_slug();
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists guides_stamp on public.guides;
create trigger guides_stamp before insert or update on public.guides
  for each row execute function public.guides_stamp();

alter table public.guides enable row level security;
drop policy if exists "members read guides" on public.guides;
create policy "members read guides" on public.guides for select to authenticated
  using (public.is_member() and (audience = 'members' or public.is_committee()));
drop policy if exists "member writes guide" on public.guides;
create policy "member writes guide" on public.guides for insert to authenticated
  with check (public.my_person_slug() is not null and ((kind <> 'handbook' and audience = 'members') or public.is_committee()));
drop policy if exists "author edits guide" on public.guides;
create policy "author edits guide" on public.guides for update to authenticated
  using (author_slug = public.my_person_slug() or public.is_committee())
  with check ((kind <> 'handbook' and audience = 'members') or public.is_committee());
drop policy if exists "author deletes guide" on public.guides;
create policy "author deletes guide" on public.guides for delete to authenticated
  using (author_slug = public.my_person_slug() or public.is_committee());
revoke all on public.guides from anon;
grant select, insert, update, delete on public.guides to authenticated;

-- ลบคู่มือแล้ว ลบห้องคุยของคู่มือนั้นด้วย
create or replace function public.guides_cleanup()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notes where target = 'guide:' || old.id;
  return old;
end;
$$;
drop trigger if exists guides_cleanup on public.guides;
create trigger guides_cleanup after delete on public.guides for each row execute function public.guides_cleanup();

-- ───────────────────────────────────────────────────────────
-- 3. ระดับทักษะที่น่าเชื่อถือ: กรรมการปรับระดับของสมาชิกได้ และสมาชิกเขียนบันทึกต่อทักษะได้
--    ระดับที่ "รับรองแล้ว" มาจากผลงานที่ผ่านการตรวจ (skill_evidence) หน้าเว็บแสดงแยกจากระดับที่สมาชิกระบุเอง
--    caps:  { รหัสทักษะ: ระดับสูงสุดที่สมาชิกตั้งเองได้ } กรรมการตั้งตอนปรับระดับ หายไปเมื่อผลงานของทักษะนั้นผ่านการตรวจ
--    notes: { รหัสทักษะ: ข้อความสั้นว่าทำอะไรได้ในทักษะนั้น } สมาชิกเขียนเอง
-- ───────────────────────────────────────────────────────────
alter table public.member_skills add column if not exists caps jsonb not null default '{}';
alter table public.member_skills add column if not exists notes jsonb not null default '{}';

alter table public.skill_log add column if not exists note text not null default '';
alter table public.skill_log add column if not exists by_slug text;
alter table public.skill_log drop constraint if exists skill_log_source_check;
alter table public.skill_log add constraint skill_log_source_check
  check (source in ('self', 'session', 'review', 'start', 'admin'));

-- ก่อนบันทึก: สมาชิกแก้เพดานเองไม่ได้ และตั้งระดับเกินเพดานไม่ได้
-- การเปลี่ยนจากกรรมการ (admin) ผลตรวจ (review) และการเช็กชื่อ (session) ผ่านได้ เพราะมาจากฟังก์ชันที่ตรวจสิทธิ์แล้ว
create or replace function public.member_skills_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare src text; k text; cap int;
begin
  src := coalesce(nullif(current_setting('hwlab.skill_source', true), ''), 'self');
  if src in ('admin', 'review', 'session') then return new; end if;
  if tg_op = 'INSERT' then new.caps := '{}'::jsonb; else new.caps := old.caps; end if;
  for k in select jsonb_object_keys(new.caps) loop
    cap := least(3, greatest(0, coalesce(nullif(new.caps ->> k, '')::int, 3)));
    if coalesce(nullif(new.skills ->> k, '')::int, 0) > cap then
      new.skills := new.skills || jsonb_build_object(k, cap);
    end if;
  end loop;
  if jsonb_typeof(new.notes) <> 'object' or char_length(new.notes::text) > 12000 then
    raise exception 'บันทึกของทักษะยาวเกินไป';
  end if;
  return new;
end;
$$;
drop trigger if exists member_skills_guard on public.member_skills;
create trigger member_skills_guard before insert or update on public.member_skills
  for each row execute function public.member_skills_guard();

-- ประวัติระดับทักษะ (เดิมใน 0012) เพิ่มที่มา admin เหตุผล และคนที่ทำ
create or replace function public.member_skills_log()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; k text; a int; b int; src text; why text;
begin
  if tg_op = 'INSERT' then o := '{}'::jsonb; else o := coalesce(old.skills, '{}'::jsonb); end if;
  n := coalesce(new.skills, '{}'::jsonb);
  src := coalesce(nullif(current_setting('hwlab.skill_source', true), ''), 'self');
  if src not in ('self', 'session', 'review', 'admin') then src := 'self'; end if;
  why := case when src = 'admin' then left(coalesce(current_setting('hwlab.skill_note', true), ''), 300) else '' end;
  for k in select distinct x from (select jsonb_object_keys(o) as x union select jsonb_object_keys(n)) keys loop
    a := least(3, greatest(0, coalesce(nullif(o ->> k, '')::int, 0)));
    b := least(3, greatest(0, coalesce(nullif(n ->> k, '')::int, 0)));
    if a <> b then
      insert into public.skill_log (person_slug, skill, level, prev, source, note, by_slug)
      values (new.person_slug, k, b, a, src, why, case when src = 'self' then null else public.my_person_slug() end);
    end if;
  end loop;
  return new;
end;
$$;

-- กรรมการปรับระดับทักษะของสมาชิก ต้องใส่เหตุผล ระดับที่ตั้งกลายเป็นเพดานของทักษะนั้น
-- ถ้าต้องการยืนยันว่าทำได้จริง ให้ใช้ certify_in_person แทน (ได้เครื่องหมายรับรอง) ฟังก์ชันนี้ไม่ได้ให้เครื่องหมายรับรอง
create or replace function public.admin_set_skill(p_person text, p_skill text, p_level int, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_committee() then raise exception 'ทำได้เฉพาะกรรมการ'; end if;
  if p_person = public.my_person_slug() then raise exception 'ปรับระดับของตัวเองไม่ได้ ต้องให้กรรมการคนอื่นทำ'; end if;
  if p_level is null or p_level < 0 or p_level > 3 then raise exception 'ระดับไม่ถูกต้อง'; end if;
  if p_skill !~ '^[a-z0-9-]{1,40}$' then raise exception 'รหัสทักษะไม่ถูกต้อง'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'ต้องใส่เหตุผลที่ปรับระดับ'; end if;
  if not exists (select 1 from public.people where slug = p_person and left_at is null) then
    raise exception 'ไม่พบสมาชิกคนนี้';
  end if;
  perform set_config('hwlab.skill_source', 'admin', true);
  perform set_config('hwlab.skill_note', left(btrim(p_reason), 300), true);
  insert into public.member_skills (person_slug, skills, caps)
  values (p_person, jsonb_build_object(p_skill, p_level), jsonb_build_object(p_skill, p_level))
  on conflict (person_slug) do update
    set skills = public.member_skills.skills || jsonb_build_object(p_skill, p_level),
        caps = public.member_skills.caps || jsonb_build_object(p_skill, p_level),
        updated_at = now();
  perform set_config('hwlab.skill_source', '', true);
  perform set_config('hwlab.skill_note', '', true);
end;
$$;
revoke all on function public.admin_set_skill(text, text, int, text) from public, anon;
grant execute on function public.admin_set_skill(text, text, int, text) to authenticated;

-- ตรวจผลงาน (เดิมใน 0012): ผ่านแล้วเอาเพดานของทักษะนั้นออก เพราะมีหลักฐานแล้ว
create or replace function public.review_evidence(p_id bigint, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare e record; skill text;
begin
  select * into e from public.skill_evidence where id = p_id for update;
  if not found then raise exception 'ไม่พบผลงานนี้'; end if;
  if not public.can_review(e.target) then raise exception 'ตรวจได้เฉพาะกรรมการ หรือหัวหน้าสายของหัวข้อนี้'; end if;
  if e.person_slug = public.my_person_slug() then raise exception 'ตรวจผลงานของตัวเองไม่ได้ ต้องให้คนอื่นตรวจ'; end if;

  update public.skill_evidence
     set status = case when p_approve then 'approved' else 'rejected' end,
         review_note = left(coalesce(p_note, ''), 600),
         reviewer_slug = public.my_person_slug(),
         reviewed_at = now()
   where id = p_id;

  if p_approve and e.target like 'skill:%' then
    skill := substring(e.target from 7);
    perform set_config('hwlab.skill_source', 'review', true);
    insert into public.member_skills (person_slug, skills) values (e.person_slug, jsonb_build_object(skill, e.level))
    on conflict (person_slug) do update
      set skills = case
            when coalesce((public.member_skills.skills ->> skill)::int, 0) >= e.level then public.member_skills.skills
            else public.member_skills.skills || jsonb_build_object(skill, e.level)
          end,
          caps = public.member_skills.caps - skill,
          updated_at = now();
    perform set_config('hwlab.skill_source', '', true);
  end if;
end;
$$;

-- สมาชิกเขียนบันทึกของตัวเองต่อทักษะ: ทำอะไรได้ในทักษะนั้น (ไม่เกิน 300 ตัวอักษร ว่าง = ลบ)
create or replace function public.set_skill_note(p_skill text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare me text := public.my_person_slug(); txt text := left(btrim(coalesce(p_note, '')), 300);
begin
  if me is null then raise exception 'บัญชีนี้ยังไม่มีการ์ดสมาชิก'; end if;
  if p_skill !~ '^[a-z0-9-]{1,40}$' then raise exception 'รหัสทักษะไม่ถูกต้อง'; end if;
  insert into public.member_skills (person_slug, notes)
  values (me, case when txt = '' then '{}'::jsonb else jsonb_build_object(p_skill, txt) end)
  on conflict (person_slug) do update
    set notes = case when txt = '' then public.member_skills.notes - p_skill
                     else public.member_skills.notes || jsonb_build_object(p_skill, txt) end;
end;
$$;
revoke all on function public.set_skill_note(text, text) from public, anon;
grant execute on function public.set_skill_note(text, text) to authenticated;
