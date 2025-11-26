-- Drop the existing daily_status table and recreate with simplified schema
drop table if exists public.daily_status;

-- Create simplified daily_status table
create table public.daily_status (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('bad', 'neutral', 'good')),
  created_at timestamptz not null default now(),
  status_date date not null default current_date,

  -- Ensure only one status per student per day
  unique(student_id, status_date)
);

-- Create function to auto-set status_date from created_at
create or replace function set_status_date()
returns trigger as $$
begin
  new.status_date := date(new.created_at);
  return new;
end;
$$ language plpgsql immutable;

-- Create trigger to automatically set status_date
create trigger set_daily_status_date
  before insert or update on public.daily_status
  for each row
  execute function set_status_date();

-- Create index for faster lookups
create index idx_daily_status_student_date on public.daily_status(student_id, status_date desc);
create index idx_daily_status_created_at on public.daily_status(created_at desc);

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
    (created_at::date) = current_date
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
