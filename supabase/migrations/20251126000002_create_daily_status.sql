-- Create daily_status table to track student daily mood/feeling
create table if not exists public.daily_status (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('bad', 'neutral', 'good')),
  recorded_at timestamptz not null default now(),
  status_date date not null default current_date,
  created_at timestamptz default now(),

  -- Ensure only one status per student per day
  unique(student_id, status_date)
);

-- Create index for faster lookups
create index idx_daily_status_student_date on public.daily_status(student_id, status_date desc);
create index idx_daily_status_recorded_at on public.daily_status(recorded_at desc);

-- Enable RLS
alter table public.daily_status enable row level security;

-- RLS Policies
-- Students can view their own status records
create policy "Students can view own daily status"
  on public.daily_status
  for select
  using (
    auth.uid() = student_id
  );

-- Students can insert their own status records
create policy "Students can insert own daily status"
  on public.daily_status
  for insert
  with check (
    auth.uid() = student_id
  );

-- Students can update their own status records (for same day only)
create policy "Students can update own daily status same day"
  on public.daily_status
  for update
  using (
    auth.uid() = student_id and
    status_date = current_date
  );

-- Parents can view their children's daily status
create policy "Parents can view children daily status"
  on public.daily_status
  for select
  using (
    exists (
      select 1 from public.parent_student_links
      where parent_id = auth.uid()
      and student_id = daily_status.student_id
    )
  );

-- Admins can view all daily status records
create policy "Admins can view all daily status"
  on public.daily_status
  for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role = 'admin'
    )
  );
