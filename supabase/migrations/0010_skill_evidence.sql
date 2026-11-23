-- ส่งผลงานให้กรรมการประเมินระดับทักษะ (Pentor ขอ 24 พ.ย. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0009 ก่อน
--
-- สมาชิกส่งลิงก์ผลงาน (GitHub คลิป รูปใน Drive) ของทักษะหนึ่งเรื่อง พร้อมระดับที่ขอ
-- กรรมการตรวจแล้วให้ผ่านหรือไม่ผ่าน พร้อมความเห็น
-- ทักษะพื้นฐานและเฉพาะทาง ('skill:<รหัส>'): ผ่านแล้วระดับใน member_skills ขยับขึ้นให้เอง
-- ทักษะในแผนที่ของสาย ('track:<สาย>:<หัวข้อ>'): ผลงานที่ผ่านคือหลักฐานของหัวข้อนั้น

create table if not exists public.skill_evidence (
  id            bigint generated always as identity primary key,
  person_slug   text not null references public.people (slug) on update cascade on delete cascade,
  target        text not null check (target ~ '^(skill:[a-z0-9-]{1,40}|track:[a-z0-9-]{1,40}:[a-z0-9-]{1,40})$'),
  level         int not null check (level in (2, 3)),   -- 2 ทำได้เอง, 3 สอนได้
  url           text not null check (url ~ '^https?://' and char_length(url) <= 500),
  note          text not null default '' check (char_length(note) <= 600),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note   text not null default '' check (char_length(review_note) <= 600),
  reviewer_slug text references public.people (slug) on update cascade on delete set null,
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz
);
create index if not exists skill_evidence_person_idx on public.skill_evidence (person_slug, target);
create index if not exists skill_evidence_status_idx on public.skill_evidence (status, created_at);

-- ของที่ส่งใหม่ต้องเป็น "รอตรวจ" เสมอ คนส่งตั้งผลตรวจเองไม่ได้
create or replace function public.skill_evidence_new()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.status := 'pending';
  new.review_note := '';
  new.reviewer_slug := null;
  new.reviewed_at := null;
  new.created_at := now();
  return new;
end;
$$;
drop trigger if exists skill_evidence_new on public.skill_evidence;
create trigger skill_evidence_new before insert on public.skill_evidence for each row execute function public.skill_evidence_new();

alter table public.skill_evidence enable row level security;

-- เจ้าของเห็นของตัวเองทุกอัน กรรมการเห็นทุกอัน สมาชิกคนอื่นเห็นเฉพาะที่ผ่านแล้ว
drop policy if exists "read evidence" on public.skill_evidence;
create policy "read evidence" on public.skill_evidence for select to authenticated
  using (person_slug = public.my_person_slug() or public.is_committee() or (status = 'approved' and public.is_member()));

drop policy if exists "member submits evidence" on public.skill_evidence;
create policy "member submits evidence" on public.skill_evidence for insert to authenticated
  with check (person_slug = public.my_person_slug());

-- ถอนได้เฉพาะที่ยังไม่ผ่าน กรรมการลบได้ทุกอัน
drop policy if exists "withdraw evidence" on public.skill_evidence;
create policy "withdraw evidence" on public.skill_evidence for delete to authenticated
  using ((person_slug = public.my_person_slug() and status <> 'approved') or public.is_committee());

revoke all on public.skill_evidence from anon;
grant select, insert, delete on public.skill_evidence to authenticated;

-- กรรมการตรวจผลงาน: ผ่านหรือไม่ผ่าน พร้อมความเห็น ผ่านแล้วขยับระดับทักษะให้ (ไม่ลดระดับที่มีอยู่)
create or replace function public.review_evidence(p_id bigint, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare e record; skill text;
begin
  if not public.is_committee() then raise exception 'ตรวจได้เฉพาะกรรมการ'; end if;
  select * into e from public.skill_evidence where id = p_id for update;
  if not found then raise exception 'ไม่เจอผลงานนี้'; end if;
  if e.person_slug = public.my_person_slug() then raise exception 'ตรวจผลงานของตัวเองไม่ได้ ให้กรรมการคนอื่นตรวจ'; end if;

  update public.skill_evidence
     set status = case when p_approve then 'approved' else 'rejected' end,
         review_note = left(coalesce(p_note, ''), 600),
         reviewer_slug = public.my_person_slug(),
         reviewed_at = now()
   where id = p_id;

  if p_approve and e.target like 'skill:%' then
    skill := substring(e.target from 7);
    insert into public.member_skills (person_slug, skills) values (e.person_slug, jsonb_build_object(skill, e.level))
    on conflict (person_slug) do update
      set skills = case
        when coalesce((public.member_skills.skills ->> skill)::int, 0) >= e.level then public.member_skills.skills
        else public.member_skills.skills || jsonb_build_object(skill, e.level)
      end,
      updated_at = now();
  end if;
end;
$$;
revoke all on function public.review_evidence(bigint, boolean, text) from public, anon;
grant execute on function public.review_evidence(bigint, boolean, text) to authenticated;
