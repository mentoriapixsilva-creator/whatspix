-- Políticas RLS (idempotentes)

-- user_roles: dono pode ver, admin pode ver tudo; inserir/alterar só admin
do $$ begin
  begin
    create policy "user_roles_select_own_or_admin" on public.user_roles
      for select using (
        user_id = auth.uid() or public.is_admin()
      );
  exception when others then null; end;

  begin
    create policy "user_roles_insert_admin" on public.user_roles
      for insert with check (public.is_admin());
  exception when others then null; end;

  begin
    create policy "user_roles_update_admin" on public.user_roles
      for update using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  begin
    create policy "user_roles_delete_admin" on public.user_roles
      for delete using (public.is_admin());
  exception when others then null; end;
end $$;

-- lesson_bookmarks: cada usuário gerencia seus próprios; admin gerencia todos
do $$ begin
  begin
    create policy "lesson_bookmarks_select_own_or_admin" on public.lesson_bookmarks
      for select using (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "lesson_bookmarks_insert_own_or_admin" on public.lesson_bookmarks
      for insert with check (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "lesson_bookmarks_update_own_or_admin" on public.lesson_bookmarks
      for update using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "lesson_bookmarks_delete_own_or_admin" on public.lesson_bookmarks
      for delete using (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;
end $$;

-- saved_items: cada usuário acessa seus próprios; admin acessa/gerencia todos
do $$ begin
  begin
    create policy "saved_items_select_own_or_admin" on public.saved_items
      for select using (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "saved_items_insert_own_or_admin" on public.saved_items
      for insert with check (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "saved_items_update_own_or_admin" on public.saved_items
      for update using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;

  begin
    create policy "saved_items_delete_own_or_admin" on public.saved_items
      for delete using (user_id = auth.uid() or public.is_admin());
  exception when others then null; end;
end $$;

-- Compatibilidade: adicionar colunas extras na tabela offers, se não existirem
do $$ begin
  begin alter table public.offers add column if not exists category text default 'Geral'; exception when others then null; end;
  begin alter table public.offers add column if not exists bot_link text; exception when others then null; end;
  begin alter table public.offers add column if not exists conversion_rate text default '0%'; exception when others then null; end;
  begin alter table public.offers add column if not exists show_test_button boolean default true; exception when others then null; end;
  begin alter table public.offers add column if not exists test_link text default 'https://app.botprooficial.com.br/'; exception when others then null; end;
end $$;

-- cursos/modulos/aulas/ofertas: leitura para autenticados; escrita apenas admin
do $$ begin
  -- courses
  begin
    create policy "courses_select_auth" on public.courses for select using (auth.role() = 'authenticated');
  exception when others then null; end;
  begin
    create policy "courses_write_admin" on public.courses for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- modules
  begin
    create policy "modules_select_auth" on public.modules for select using (auth.role() = 'authenticated');
  exception when others then null; end;
  begin
    create policy "modules_write_admin" on public.modules for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- lessons
  begin
    create policy "lessons_select_auth" on public.lessons for select using (auth.role() = 'authenticated');
  exception when others then null; end;
  begin
    create policy "lessons_write_admin" on public.lessons for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- offers
  -- Restringir leitura de ofertas: admin vê todas; usuários veem apenas ofertas atribuídas
  begin
    drop policy if exists "offers_select_auth" on public.offers;
  exception when others then null; end;
  begin
    create policy "offers_select_assigned_or_admin" on public.offers
      for select using (
        public.is_admin() OR EXISTS (
          select 1 from public.student_offers so
          where so.offer_id = public.offers.id and so.user_id = auth.uid()
        )
      );
  exception when others then null; end;
  -- Permitir leitura pública de ofertas da Loja ativas
  begin
    create policy "offers_select_public_store" on public.offers
      for select
      to anon, authenticated
      using (
        lower(coalesce(public.offers.category, '')) = 'loja' and
        coalesce(public.offers.active, false) = true
      );
  exception when others then null; end;
  begin
    create policy "offers_write_admin" on public.offers for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;
end $$;

-- Tabelas por usuário: acesso apenas ao próprio
do $$ begin
  -- enrollments
  begin
    create policy "enrollments_select_own" on public.enrollments for select using (user_id = auth.uid());
  exception when others then null; end;
  begin
    create policy "enrollments_write_own" on public.enrollments for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  exception when others then null; end;

  -- lesson_progress
  begin
    create policy "lesson_progress_select_own" on public.lesson_progress for select using (user_id = auth.uid());
  exception when others then null; end;
  begin
    create policy "lesson_progress_write_own" on public.lesson_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  exception when others then null; end;

  -- Permitir que administradores leiam/escrevam qualquer progresso
  begin
    create policy "lesson_progress_admin_all" on public.lesson_progress for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- Compatibilidade: adicionar colunas esperadas pelo app, se não existirem
  begin alter table public.lesson_progress add column if not exists course_id uuid; exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists module_id uuid; exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists watch_time_seconds int default 0; exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists last_position_seconds int default 0; exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists completed_at timestamptz; exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists created_at timestamptz default now(); exception when others then null; end;
  begin alter table public.lesson_progress add column if not exists updated_at timestamptz default now(); exception when others then null; end;

  -- student_offers
  begin
    create policy "student_offers_select_own" on public.student_offers for select using (user_id = auth.uid());
  exception when others then null; end;
  begin
    create policy "student_offers_write_own" on public.student_offers for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  exception when others then null; end;

  -- Permitir operações por administradores em student_offers
  begin
    create policy "student_offers_select_admin" on public.student_offers for select using (public.is_admin());
  exception when others then null; end;
  begin
    create policy "student_offers_write_admin" on public.student_offers for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- orders
  begin
    create policy "orders_select_own" on public.orders for select using (user_id = auth.uid());
  exception when others then null; end;
  begin
    create policy "orders_write_own" on public.orders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  exception when others then null; end;

  -- audit_logs: somente admin pode ver e gravar
  begin
    create policy "audit_logs_admin_only" on public.audit_logs for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;

  -- app_settings: somente admin pode ver e gravar
  begin
    create policy "app_settings_admin_only" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;
end $$;

-- Permitir leitura de imagens de módulos para usuários autenticados
do $$ begin
  begin
    create policy "app_settings_select_module_images_authenticated" on public.app_settings
      for select
      to authenticated
      using (key = 'module_images');
  exception when others then null; end;
end $$;

-- Políticas para simple_students (idempotentes)
do $$ begin
  begin
    create policy "simple_students_select_policy" on public.simple_students
      for select using (true);
  exception when others then null; end;

  begin
    create policy "simple_students_insert_policy" on public.simple_students
      for insert with check (true);
  exception when others then null; end;

  begin
    create policy "simple_students_update_policy" on public.simple_students
      for update using (true);
  exception when others then null; end;

  -- Corrigir DELETE para usar public.is_admin() em vez de profiles.role
  begin
    drop policy if exists "simple_students_delete_policy" on public.simple_students;
  exception when others then null; end;
  begin
    create policy "simple_students_delete_policy" on public.simple_students
      for delete using (public.is_admin());
  exception when others then null; end;
end $$;

-- Políticas para simple_student_offers (idempotentes)
do $$ begin
  begin
    create policy "simple_student_offers_select_policy" on public.simple_student_offers
      for select using (true);
  exception when others then null; end;

  begin
    create policy "simple_student_offers_insert_policy" on public.simple_student_offers
      for insert with check (true);
  exception when others then null; end;

  begin
    create policy "simple_student_offers_update_policy" on public.simple_student_offers
      for update using (true);
  exception when others then null; end;

  -- Corrigir DELETE para usar public.is_admin() em vez de profiles.role
  begin
    drop policy if exists "simple_student_offers_delete_policy" on public.simple_student_offers;
  exception when others then null; end;
  begin
    create policy "simple_student_offers_delete_policy" on public.simple_student_offers
      for delete using (public.is_admin());
  exception when others then null; end;
end $$;