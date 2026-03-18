create table if not exists agent_memory (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  session_id uuid, content text not null, memory_type text default 'general',
  created_at timestamptz default now()
);
alter table agent_memory enable row level security;
create policy "Users manage own memory" on agent_memory for all using (auth.uid() = user_id);
