create table if not exists feedback (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  message_id uuid, session_id uuid references chat_sessions(id) on delete cascade,
  rating integer check (rating between 1 and 5), comment text,
  created_at timestamptz default now()
);
alter table feedback enable row level security;
create policy "Users manage own feedback" on feedback for all using (auth.uid() = user_id);
