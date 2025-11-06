# Esquema de Banco de Dados (Supabase)

Este documento descreve o esquema relacional implementado para cobrir os requisitos de cursos, aprendizado, ofertas e pedidos.

## Relações e Tabelas

- `profiles` (existente)
  - Chave primária: `id uuid`
  - Uso: perfis de usuário autenticado

- `user_roles`
  - PK: `(user_id, role)`
  - FK: `user_id -> profiles.id`
  - Papel: controla privilégios; `role ∈ {admin, moderator, instructor, student}`

- `courses`
  - PK: `id uuid`
  - Único: `slug`
  - FK: `created_by -> profiles.id`
  - Índices: `status`

- `modules`
  - PK: `id uuid`
  - FK: `course_id -> courses.id`
  - Índices: `(course_id, position)`

- `lessons`
  - PK: `id uuid`
  - FK: `module_id -> modules.id`
  - Índices: `(module_id, position)`

- `enrollments`
  - PK: `id uuid`
  - Único: `(user_id, course_id)`
  - FK: `user_id -> profiles.id`, `course_id -> courses.id`
  - Índices: `user_id`, `course_id`

- `lesson_progress`
  - PK: `id uuid`
  - Único: `(user_id, lesson_id)`
  - FK: `user_id -> profiles.id`, `lesson_id -> lessons.id`
  - Índices: `user_id`, `lesson_id`

- `offers`
  - PK: `id uuid`
  - FK: `course_id -> courses.id (nullable)`
  - Índices: `active`, `course_id`

- `student_offers` (junção N:N)
  - PK: `id uuid`
  - Único: `(user_id, offer_id)`
  - FK: `user_id -> profiles.id`, `offer_id -> offers.id`
  - Índices: `user_id`, `offer_id`

- `orders`
  - PK: `id uuid`
  - FK: `user_id -> profiles.id`, `offer_id -> offers.id (nullable)`
  - Índices: `user_id`, `status`, `created_at desc`

- `audit_logs`
  - PK: `id uuid`
  - FK: `actor_id -> profiles.id (nullable)`
  - Índices: `created_at desc`, `(entity_type, entity_id)`

- `course_history` (existente)
  - PK: `id uuid`
  - Finalidade: rastreio histórico leve

## Tipos e Restrições

- Datatypes: `uuid`, `text`, `int`, `boolean`, `timestamptz`, `jsonb`.
- Restrições:
  - `status` em `courses`, `enrollments`, `student_offers`, `orders` com `CHECK` para valores permitidos.
  - `percentage` em `lesson_progress` entre 0 e 100.
  - Unicidades para evitar duplicatas (`slug`, `(user_id, course_id)`, `(user_id, lesson_id)`, `(user_id, offer_id)`).

## Segurança (RLS)

- Função `public.is_admin()` para verificar papel admin via `user_roles`.
- Tabelas por usuário (`enrollments`, `lesson_progress`, `student_offers`, `orders`): políticas “own row”.
- Conteúdo administrado (`courses`, `modules`, `lessons`, `offers`): leitura para autenticados, escrita somente admin.
- `audit_logs`: acesso somente admin.
- `user_roles`: dono pode ver o próprio, admin gerencia tudo.

## Índices

- Otimizam consultas frequentes por status, relacionamento e ordenação.
- Principais: `idx_courses_status`, `idx_modules_course_position`, `idx_lessons_module_position`, `idx_enrollments_user`, `idx_enrollments_course`, `idx_lesson_progress_user`, `idx_lesson_progress_lesson`, `idx_offers_active`, `idx_offers_course`, `idx_student_offers_user`, `idx_student_offers_offer`, `idx_orders_user`, `idx_orders_status`, `idx_orders_created_at`, `idx_audit_logs_created_at`, `idx_audit_logs_entity`.

## Triggers

- `touch_updated_at` atualiza `updated_at` em `courses`, `modules`, `lessons`, `offers`.

## Operacional

- Aplicação do esquema: `npm run db:apply`.
- Conceder papel admin: `npm run roles:grant-admin` (usa `VITE_ADMIN_EMAIL`).
- Validar segurança: `npm run validate:supabase`.

## Observações

- Operações administrativas devem usar `SUPABASE_SERVICE_ROLE_KEY` via backend/script.
- Evite expor chaves sensíveis em variáveis `VITE_`.