create table if not exists symptom_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  session_id uuid references chat_sessions(id) on delete set null,
  symptom text not null, risk_level text default 'low',
  recorded_at timestamptz default now()
);
alter table symptom_history enable row level security;
create policy "Users manage own symptoms" on symptom_history for all using (auth.uid() = user_id);
create index on symptom_history(user_id, recorded_at desc);
