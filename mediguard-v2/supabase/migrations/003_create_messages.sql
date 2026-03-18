create table if not exists chat_messages (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references chat_sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('user','assistant','system')),
  content text not null, agent_steps jsonb default '[]',
  tokens_used integer default 0, cost_usd numeric default 0,
  model_used text default '', risk_level text default 'low',
  hitl_triggered boolean default false,
  created_at timestamptz default now()
);
alter table chat_messages enable row level security;
create policy "Users manage own messages" on chat_messages for all using (auth.uid() = user_id);
create index on chat_messages(session_id, created_at);
