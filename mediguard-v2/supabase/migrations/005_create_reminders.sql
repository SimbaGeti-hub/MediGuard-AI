create table if not exists medication_reminders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  medication_name text not null, dosage text, frequency text default 'daily',
  times jsonb default '["08:00"]', notes text, active boolean default true,
  created_at timestamptz default now()
);
alter table medication_reminders enable row level security;
create policy "Users manage own reminders" on medication_reminders for all using (auth.uid() = user_id);
