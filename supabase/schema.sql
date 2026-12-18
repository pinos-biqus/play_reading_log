-- Supabase 대시보드 > SQL Editor에 붙여넣고 실행하세요.
create table if not exists public.meetings (
  id bigint generated always as identity primary key,
  meeting_date date not null,
  title text not null check (char_length(title) between 1 and 200),
  author text not null default '',
  place text not null default '',
  participants text not null default '',
  reading_range text not null default '',
  tags text not null default '',
  discussion text not null default '',
  memorable_lines text not null default '',
  next_plan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.meetings enable row level security;

-- 누구나 읽을 수 있습니다. 기록을 비공개로 두고 싶으면 이 정책을
-- "to authenticated" 로 바꾸세요.
drop policy if exists "meetings are readable by everyone" on public.meetings;
create policy "meetings are readable by everyone"
  on public.meetings for select
  using (true);

-- 쓰고 고치고 지우는 일은 로그인한 사람만 할 수 있습니다.
drop policy if exists "signed-in users can insert" on public.meetings;
create policy "signed-in users can insert"
  on public.meetings for insert to authenticated
  with check (true);

drop policy if exists "signed-in users can update" on public.meetings;
create policy "signed-in users can update"
  on public.meetings for update to authenticated
  using (true) with check (true);

drop policy if exists "signed-in users can delete" on public.meetings;
create policy "signed-in users can delete"
  on public.meetings for delete to authenticated
  using (true);

-- 최근 Supabase 프로젝트는 새 테이블을 Data API에 자동으로 열지 않으므로
-- 앱이 쓸 권한을 명시적으로 줍니다. 실제 행 접근은 위 RLS 정책이 제한합니다.
grant select on public.meetings to anon;
grant select, insert, update, delete on public.meetings to authenticated;
grant all on public.meetings to service_role;
