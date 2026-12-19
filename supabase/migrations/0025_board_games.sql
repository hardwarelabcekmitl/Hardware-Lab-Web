-- คลังบอร์ดเกมของแล็บ และหน้าสาธารณะ /games (Pentor สั่ง 19 ธ.ค. 2569)
-- วิธีใช้: วางทั้งไฟล์ใน SQL Editor แล้วกด Run รันซ้ำได้ ต้องรัน 0023 ก่อน
--
-- คนนอกเปิดดูรายการเกมได้โดยไม่ต้องเข้าสู่ระบบ (สแกน QR ที่แล็บ) เห็นเฉพาะเกมที่ is_public
-- ตารางนี้เป็นแค็ตตาล็อกอย่างเดียว ยังไม่มีการยืม ไม่มีข้อมูลของบุคคล
-- คนที่แก้รายการได้: กรรมการ และสมาชิกที่ได้สิทธิ์ games.manage ผ่าน role
-- รูปกล่องเกมเก็บใน Storage bucket media โฟลเดอร์ games/

-- ── สิทธิ์ใหม่ games.manage ───────────────────────────────
-- รายการต้องตรงกับ PERMS ใน lib/permissions.ts (รายการเดิมจาก 0023 บวก games.manage)
alter table public.roles drop constraint if exists roles_perms_known;
alter table public.roles add constraint roles_perms_known check (
  (key = 'committee' and perms = array['all']::text[])
  or (key <> 'committee' and perms <@ array['tab.manage', 'events.manage', 'posts.manage', 'members.manage',
                                            'reviews.all', 'catalog.edit', 'grades.view', 'export',
                                            'games.manage']::text[])
);

-- ── ตารางเกม ──────────────────────────────────────────────
-- level: easy เรียนรู้ง่าย, medium ปานกลาง, hard ซับซ้อน
-- minutes: เวลาเล่นต่อรอบโดยประมาณ  copies: จำนวนชุดที่แล็บมี
create table if not exists public.board_games (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(btrim(name)) between 1 and 100),
  players_min int  not null default 2 check (players_min between 1 and 99),
  players_max int  not null default 4 check (players_max between 1 and 99),
  minutes     int  not null default 30 check (minutes between 5 and 600),
  tags        text[] not null default '{}' check (cardinality(tags) <= 6),
  level       text not null default 'easy' check (level in ('easy', 'medium', 'hard')),
  language    text not null default '' check (char_length(language) <= 40),
  copies      int  not null default 1 check (copies between 1 and 99),
  summary     text not null default '' check (char_length(summary) <= 600),
  rules_url   text check (rules_url is null or (rules_url ~ '^https://' and char_length(rules_url) <= 300)),
  photo       text check (photo is null
                          or photo ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/games/[A-Za-z0-9/_.-]+$'),
  is_public   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (players_max >= players_min)
);

alter table public.board_games enable row level security;

-- คนนอกกับสมาชิกใช้กฎคนละข้อ เพราะ anon เรียก has_perm() ไม่ได้ (บทเรียนจาก 0024)
drop policy if exists "anyone reads public games" on public.board_games;
create policy "anyone reads public games" on public.board_games
  for select to anon using (is_public);
drop policy if exists "members read games" on public.board_games;
create policy "members read games" on public.board_games
  for select to authenticated using (is_public or public.has_perm('games.manage'));
drop policy if exists "game managers write games" on public.board_games;
create policy "game managers write games" on public.board_games
  for all to authenticated
  using (public.has_perm('games.manage')) with check (public.has_perm('games.manage'));

revoke all on public.board_games from anon;
grant select on public.board_games to anon;
grant select, insert, update, delete on public.board_games to authenticated;

-- ── รูปกล่องเกมใน media/games/ ────────────────────────────
drop policy if exists "game managers upload game media" on storage.objects;
create policy "game managers upload game media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and name like 'games/%' and public.has_perm('games.manage'));
drop policy if exists "game managers read game media rows" on storage.objects;
create policy "game managers read game media rows" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and name like 'games/%' and public.has_perm('games.manage'));
drop policy if exists "game managers delete game media" on storage.objects;
create policy "game managers delete game media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and name like 'games/%' and public.has_perm('games.manage'));
