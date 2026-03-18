create table if not exists chat_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text default 'New Conversation',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table chat_sessions enable row level security;
create policy "Users manage own sessions" on chat_sessions for all using (auth.uid() = user_id);
create index on chat_sessions(user_id, updated_at desc);
