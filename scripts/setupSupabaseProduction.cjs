#!/usr/bin/env node
// Provisionamento de produção: buckets de Storage, tabela course_history e políticas RLS
// Usa conexão direta ao Postgres (pooler) com credenciais do .env

const { Pool } = require('pg');
require('dotenv').config();

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`Variável de ambiente faltando: ${name}`);
    process.exit(1);
  }
  return v;
}

const host = requireEnv('SUPABASE_DB_HOST');
const port = Number(requireEnv('SUPABASE_DB_PORT'));
const user = requireEnv('SUPABASE_DB_USER');
const password = requireEnv('SUPABASE_DB_PASSWORD');
const database = requireEnv('SUPABASE_DB_NAME');

const pool = new Pool({ host, port, user, password, database, ssl: { rejectUnauthorized: false } });

async function run(sql, params) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(sql, params);
    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

async function main() {
  console.log('🚀 Provisionando recursos no Supabase (produção)…');

  // 1) Buckets de Storage
  const storageSql = `
    -- Criar buckets se não existirem
    insert into storage.buckets (id, name, public)
    select gen_random_uuid(), 'avatars', true
    where not exists (select 1 from storage.buckets where name = 'avatars');

    insert into storage.buckets (id, name, public)
    select gen_random_uuid(), 'course-thumbnails', true
    where not exists (select 1 from storage.buckets where name = 'course-thumbnails');

    insert into storage.buckets (id, name, public)
    select gen_random_uuid(), 'lesson-materials', false
    where not exists (select 1 from storage.buckets where name = 'lesson-materials');

    insert into storage.buckets (id, name, public)
    select gen_random_uuid(), 'creative-files', true
    where not exists (select 1 from storage.buckets where name = 'creative-files');

    insert into storage.buckets (id, name, public)
    select gen_random_uuid(), 'offer-attachments', true
    where not exists (select 1 from storage.buckets where name = 'offer-attachments');

    -- Políticas para acesso autenticado ao bucket privado 'lesson-materials'
    do $$
    declare _lesson uuid;
    begin
      select id into _lesson from storage.buckets where name = 'lesson-materials';
      if _lesson is not null then
        begin
          create policy "authenticated read lesson-materials" on storage.objects
            for select using (bucket_id = _lesson and auth.role() = 'authenticated');
        exception when others then null; end;
        begin
          create policy "authenticated insert lesson-materials" on storage.objects
            for insert with check (bucket_id = _lesson and auth.role() = 'authenticated');
        exception when others then null; end;
        begin
          create policy "authenticated update own lesson-materials" on storage.objects
            for update using (bucket_id = _lesson and owner = auth.uid())
            with check (bucket_id = _lesson and owner = auth.uid());
        exception when others then null; end;
        begin
          create policy "authenticated delete own lesson-materials" on storage.objects
            for delete using (bucket_id = _lesson and owner = auth.uid());
        exception when others then null; end;
      end if;
    end $$;
  `;

  // 2) Tabela course_history + RLS
  const historySql = `
    create table if not exists public.course_history (
      id uuid primary key default gen_random_uuid(),
      course_id text not null,
      timestamp timestamptz not null,
      data jsonb not null,
      created_at timestamptz not null default now(),
      created_by uuid null
    );
    alter table public.course_history enable row level security;
    do $$ begin
      begin
        create policy "allow read course_history for authenticated" on public.course_history
          for select using (auth.role() = 'authenticated');
      exception when others then null; end;
      begin
        create policy "allow insert course_history for authenticated" on public.course_history
          for insert with check (auth.role() = 'authenticated');
      exception when others then null; end;
      begin
        create policy "allow update own course_history" on public.course_history
          for update using (created_by = auth.uid());
      exception when others then null; end;
      begin
        create policy "allow delete own course_history" on public.course_history
          for delete using (created_by = auth.uid());
      exception when others then null; end;
    end $$;
  `;

  const simpleStudentsSql = `
    -- Tabela de alunos simples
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
    alter table public.simple_students enable row level security;
    
    -- Tabela de relacionamento entre alunos simples e ofertas
    create table if not exists public.simple_student_offers (
      id uuid primary key default gen_random_uuid(),
      simple_student_id uuid not null references public.simple_students(id) on delete cascade,
      offer_id uuid not null references public.offers(id) on delete cascade,
      assigned_at timestamptz not null default now(),
      status text not null default 'active' check (status in ('active','inactive','completed')),
      unique(simple_student_id, offer_id)
    );
    alter table public.simple_student_offers enable row level security;
    
    -- Índices
    create index if not exists idx_simple_students_email on public.simple_students(lower(email));
    create index if not exists idx_simple_student_offers_student on public.simple_student_offers(simple_student_id);
    create index if not exists idx_simple_student_offers_offer on public.simple_student_offers(offer_id);
    
    -- Políticas RLS para simple_students
    do $$ begin
      begin
        create policy "simple_students_select_public" on public.simple_students
          for select using (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_students_insert_public" on public.simple_students
          for insert with check (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_students_update_public" on public.simple_students
          for update using (auth.role() in ('anon','authenticated')) with check (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_students_delete_admin" on public.simple_students
          for delete using (public.is_admin());
      exception when others then null; end;
    end $$;
    
    -- Políticas RLS para simple_student_offers
    do $$ begin
      begin
        create policy "simple_student_offers_select_public" on public.simple_student_offers
          for select using (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_student_offers_insert_public" on public.simple_student_offers
          for insert with check (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_student_offers_update_public" on public.simple_student_offers
          for update using (auth.role() in ('anon','authenticated')) with check (auth.role() in ('anon','authenticated'));
      exception when others then null; end;
      begin
        create policy "simple_student_offers_delete_admin" on public.simple_student_offers
          for delete using (public.is_admin());
      exception when others then null; end;
    end $$;
  `;

  try {
    console.log('📦 Buckets de Storage…');
    await run(storageSql);
    console.log('✅ Buckets e políticas de Storage OK');

    console.log('🗃️ Tabela course_history…');
    await run(historySql);
    console.log('✅ course_history criada/garantida com RLS');

    console.log('👥 Tabelas simple_students e simple_student_offers…');
    await run(simpleStudentsSql);
    console.log('✅ simple_students e simple_student_offers criadas/garantidas com RLS');

    console.log('🎉 Provisionamento concluído');
    await pool.end();
  } catch (err) {
    console.error('❌ Erro no provisionamento:', err.message);
    await pool.end();
    process.exit(1);
  }
}

main();