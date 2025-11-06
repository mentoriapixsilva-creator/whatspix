-- Extensões necessárias
create extension if not exists pgcrypto;

-- Tabela de papéis de usuário (controle de administração)
create table if not exists public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin','moderator','instructor','student')),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Cursos
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  thumbnail_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_courses_status on public.courses(status);

-- Módulos
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  image_url text,
  position int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_modules_course_position on public.modules(course_id, position);

-- Aulas
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  video_url text,
  duration_seconds int default 0 check (duration_seconds >= 0),
  position int not null default 1,
  materials_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lessons_module_position on public.lessons(module_id, position);

-- Matrículas de curso
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active','cancelled','completed')),
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index if not exists idx_enrollments_user on public.enrollments(user_id);
create index if not exists idx_enrollments_course on public.enrollments(course_id);

-- Progresso por aula
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  percentage int not null default 0 check (percentage >= 0 and percentage <= 100),
  completed boolean not null default false,
  last_viewed_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);
create index if not exists idx_lesson_progress_user on public.lesson_progress(user_id);
create index if not exists idx_lesson_progress_lesson on public.lesson_progress(lesson_id);

-- Bookmarks de aula por usuário
create table if not exists public.lesson_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  position_seconds int not null default 0 check (position_seconds >= 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_lesson_bookmarks_user on public.lesson_bookmarks(user_id);
create index if not exists idx_lesson_bookmarks_course on public.lesson_bookmarks(course_id);
create index if not exists idx_lesson_bookmarks_lesson on public.lesson_bookmarks(lesson_id);

-- Ofertas comerciais
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  price_cents int not null check (price_cents >= 0),
  currency text not null default 'BRL',
  -- Campos extras usados pelo app
  category text default 'Geral',
  bot_link text,
  conversion_rate text default '0%',
  show_test_button boolean default true,
  test_link text default 'https://app.botprooficial.com.br/',
  active boolean not null default true,
  course_id uuid null references public.courses(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_offers_active on public.offers(active);
create index if not exists idx_offers_course on public.offers(course_id);

-- Associação aluno-oferta (muitos-para-muitos)
create table if not exists public.student_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  purchased_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')),
  unique (user_id, offer_id)
);
create index if not exists idx_student_offers_user on public.student_offers(user_id);
create index if not exists idx_student_offers_offer on public.student_offers(offer_id);

-- Pedidos (ordens de compra)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  offer_id uuid null references public.offers(id) on delete set null,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'BRL',
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  payment_provider text,
  external_ref text,
  created_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- Itens salvos (favoritos) por usuário
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('lesson','offer','module')),
  course_id uuid null,
  lesson_id text null,
  module_id int null,
  offer_id uuid null,
  created_at timestamptz not null default now()
);
create index if not exists idx_saved_items_user on public.saved_items(user_id);
create index if not exists idx_saved_items_type on public.saved_items(type);
create index if not exists idx_saved_items_offer on public.saved_items(offer_id);
create index if not exists idx_saved_items_course on public.saved_items(course_id);

-- Alunos simples (sem necessidade de autenticação via Supabase Auth)
create table if not exists public.simple_students (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  phone text,
  status text not null default 'active' check (status in ('active','inactive','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_simple_students_status on public.simple_students(status);
create index if not exists idx_simple_students_email on public.simple_students(lower(email));

-- Simple student offers table (links simple students to offers)
create table if not exists public.simple_student_offers (
  id uuid primary key default gen_random_uuid(),
  simple_student_id uuid not null references public.simple_students(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active','inactive','completed')),
  unique(simple_student_id, offer_id)
);
create index if not exists idx_simple_student_offers_student on public.simple_student_offers(simple_student_id);
create index if not exists idx_simple_student_offers_offer on public.simple_student_offers(offer_id);

-- Configurações da aplicação
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Auditoria
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid null references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);

-- RLS: habilitar nas tabelas sensíveis
alter table public.user_roles enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.student_offers enable row level security;
alter table public.orders enable row level security;
alter table public.audit_logs enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.offers enable row level security;
alter table public.app_settings enable row level security;
alter table public.simple_students enable row level security;
alter table public.simple_student_offers enable row level security;
alter table public.lesson_bookmarks enable row level security;