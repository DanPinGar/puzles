-- ==============================================================================
-- Psicotécnicos Tragsa Pro — Migración Inicial PostgreSQL + Supabase RLS
-- Ejecuta este script en Supabase SQL Editor o con Drizzle Kit.
-- ==============================================================================

create extension if not exists "pgcrypto";

-- 1. Perfiles de usuario (vinculados a auth.users de Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  preferred_font_size text not null default 'md' check (preferred_font_size in ('sm', 'md', 'lg')),
  target_exam_date text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Lista blanca de acceso privado (escalable a acceso público)
create table if not exists public.allowed_emails (
  email text primary key,
  role text not null default 'student' check (role in ('student', 'admin')),
  note text,
  created_at timestamptz not null default now()
);

-- 3. Banco de preguntas curadas (sembrado desde @psico/engine y ampliable)
create table if not exists public.curated_questions (
  id text primary key,
  category text not null,
  subcategory text not null,
  difficulty integer not null default 2,
  passage_title text,
  passage text,
  prompt text not null,
  stimulus_text text,
  options_json jsonb not null,
  correct_option_id text not null check (correct_option_id in ('a', 'b', 'c', 'd')),
  explanation text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_curated_questions_cat_sub
  on public.curated_questions (category, subcategory);

-- 4. Sesiones de examen psicotécnico
create table if not exists public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null,
  title text not null,
  seed text not null,
  penalty_mode text not null default 'none',
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  config_json jsonb not null,
  questions_json jsonb not null,
  answers_json jsonb not null default '[]'::jsonb,
  summary_json jsonb,
  duration_seconds integer not null,
  elapsed_seconds integer not null default 0,
  total_questions integer not null,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  unanswered_count integer not null default 0,
  net_points double precision not null default 0,
  score_over_10 double precision not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_exam_sessions_user_started
  on public.exam_sessions (user_id, started_at desc);

create index if not exists idx_exam_sessions_user_status
  on public.exam_sessions (user_id, status);

-- 5. Estadísticas por pregunta del usuario (fallos a repasar y favoritas)
create table if not exists public.user_question_stats (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  category text not null,
  subcategory text not null,
  question_snapshot jsonb not null,
  times_seen integer not null default 0,
  times_correct integer not null default 0,
  times_wrong integer not null default 0,
  needs_review boolean not null default false,
  is_favorite boolean not null default false,
  last_answered_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create index if not exists idx_user_q_stats_review
  on public.user_question_stats (user_id, needs_review);

create index if not exists idx_user_q_stats_fav
  on public.user_question_stats (user_id, is_favorite);

-- 6. Reportes de preguntas (!)
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  category text not null,
  subcategory text not null,
  reason text not null,
  comment text,
  question_snapshot jsonb,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_question_reports_status
  on public.question_reports (status, created_at desc);

-- 7. Sesiones de la Prueba Competencial de Tragsa (Mejor / Peor)
create table if not exists public.competency_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  block_count integer not null,
  duration_seconds integer not null,
  elapsed_seconds integer not null default 0,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  answers_json jsonb not null default '[]'::jsonb,
  result_json jsonb,
  overall_score_over_20 double precision not null default 0,
  consistency_index integer not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_competency_sessions_user
  on public.competency_sessions (user_id, started_at desc);

-- ==============================================================================
-- Trigger automático: crea el perfil al registrarse un usuario en Supabase Auth
-- ==============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text := 'student';
begin
  select coalesce(ae.role, 'student') into assigned_role
  from public.allowed_emails ae
  where lower(ae.email) = lower(new.email)
  limit 1;

  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    coalesce(assigned_role, 'student')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==============================================================================
-- Row Level Security (RLS)
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.curated_questions enable row level security;
alter table public.exam_sessions enable row level security;
alter table public.user_question_stats enable row level security;
alter table public.question_reports enable row level security;
alter table public.competency_sessions enable row level security;

-- Perfiles: cada usuario lee y actualiza solo su propio perfil
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Sesiones de examen: estrictamente privadas por usuario
create policy "exam_sessions_all_own" on public.exam_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Estadísticas por pregunta: estrictamente privadas por usuario
create policy "user_question_stats_all_own" on public.user_question_stats
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Reportes: cada usuario crea y consulta sus propios reportes
create policy "question_reports_own" on public.question_reports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Sesiones competenciales: estrictamente privadas por usuario
create policy "competency_sessions_all_own" on public.competency_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Curated questions: lectura solo desde servidor (service role / Drizzle) para no exponer respuestas
-- Allowed emails: gestionado desde servidor (service role / Drizzle)
