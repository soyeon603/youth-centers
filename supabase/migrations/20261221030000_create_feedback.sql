-- 앱 안의 문의·수정 요청. 누구나 보낼 수만 있고(insert), 읽기·수정·삭제는 막아 둡니다(운영자는 대시보드에서 확인).
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 1000),
  contact text check (contact is null or char_length(contact) <= 200),
  center_id text check (center_id is null or char_length(center_id) <= 64),
  platform text check (platform is null or char_length(platform) <= 16),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;

create policy "anyone can send feedback"
  on public.feedback for insert
  to anon, authenticated
  with check (
    char_length(message) between 1 and 1000
    and (contact is null or char_length(contact) <= 200)
  );
