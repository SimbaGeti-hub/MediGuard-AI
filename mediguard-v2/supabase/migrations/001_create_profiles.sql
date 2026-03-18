create table if not exists profiles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade unique not null,
  full_name text, age integer, gender text, blood_type text,
  weight_kg numeric, height_cm numeric,
  medical_conditions text, medications text, allergies text,
  emergency_contact_name text, emergency_contact_phone text, emergency_contact_relationship text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table profiles enable row level security;
create policy "Users manage own profile" on profiles for all using (auth.uid() = user_id);
