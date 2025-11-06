#!/usr/bin/env node
// Valida RLS e políticas em public.profiles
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

(async () => {
  const client = await pool.connect();
  try {
    const rlsStatus = await client.query(`
      select c.relname as table, c.relrowsecurity as rls_enabled
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'profiles';
    `);

    const policies = await client.query(`
      select policyname as policy_name, permissive, roles, cmd, qual, with_check
      from pg_policies
      where schemaname = 'public' and tablename = 'profiles';
    `);

    console.log('🔎 RLS status em public.profiles:', rlsStatus.rows[0]);
    console.log('📜 Políticas ativas:');
    for (const p of policies.rows) {
      console.log(`- ${p.policy_name} (cmd=${p.cmd}) roles=${p.roles}`);
    }
  } catch (err) {
    console.error('❌ Erro ao validar segurança:', err.message);
    process.exit(1);
  } finally {
    pool.end();
  }
})();