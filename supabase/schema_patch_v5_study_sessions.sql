-- ==============================================================================
-- College System (Kuliah Hub) — Schema Patch V5 (Course Independent Study Engine)
-- ==============================================================================

-- 1. Tambah kuota target belajar mingguan pada tabel courses (default 2 jam/minggu)
alter table public.courses
  add column if not exists weekly_study_target_hours int not null default 2
  check (weekly_study_target_hours >= 0 and weekly_study_target_hours <= 40);

-- 2. Tabel sesi belajar mandiri per mata kuliah
create table if not exists public.course_study_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lecture_note_id uuid references public.lecture_notes(id) on delete set null,
  study_date date not null default current_date,
  duration_minutes int not null check (duration_minutes > 0),
  topic_covered text not null,
  notes text,
  is_unclear_resolved boolean default false,
  source text default 'manual' check (source in ('manual', 'activity_tracker')),
  created_at timestamptz default now()
);

-- 3. Row Level Security (Supabase Best Practices: TO authenticated + initPlan select)
alter table public.course_study_sessions enable row level security;

drop policy if exists "own course_study_sessions" on public.course_study_sessions;
create policy "own course_study_sessions" on public.course_study_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 4. Performance Index untuk query agregasi mingguan per mata kuliah
create index if not exists idx_study_sessions_user_course_date
  on public.course_study_sessions (user_id, course_id, study_date desc);

create index if not exists idx_study_sessions_lecture_note
  on public.course_study_sessions (lecture_note_id)
  where lecture_note_id is not null;
