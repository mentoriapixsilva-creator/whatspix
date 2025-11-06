#!/usr/bin/env node
// Habilita RLS e cria políticas seguras na tabela public.profiles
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

async function run(sql) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(sql);
    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

const sql = `
  -- Garantir tabela profiles (sem alterar estrutura existente)
  create table if not exists public.profiles (
    id uuid primary key,
    username text,
    display_name text,
    bio text,
    reputation_points int default 0,
    level int default 1,
    avatar_url text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  -- Habilitar RLS
  alter table public.profiles enable row level security;

  -- Políticas idempotentes
  do $$ begin
    begin
      create policy "profiles_select_authenticated" on public.profiles
        for select using (auth.role() = 'authenticated');
    exception when others then null; end;

    begin
      create policy "profiles_insert_own" on public.profiles
        for insert with check (auth.role() = 'authenticated' and id = auth.uid());
    exception when others then null; end;

    begin
      create policy "profiles_update_own" on public.profiles
        for update using (id = auth.uid()) with check (id = auth.uid());
    exception when others then null; end;

    -- Não permitir delete por padrão (apenas service_role consegue)
  end $$;
`;

(async () => {
  console.log('🔐 Aplicando RLS e políticas em public.profiles…');
  try {
    await run(sql);
    console.log('✅ RLS e políticas aplicadas com sucesso.');
    await pool.end();
  } catch (err) {
    console.error('❌ Erro ao aplicar políticas:', err.message);
    await pool.end();
    process.exit(1);
  }
})();