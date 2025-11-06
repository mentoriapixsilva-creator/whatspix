const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const client = new Client({
  host: process.env.SUPABASE_DB_HOST,
  port: Number(process.env.SUPABASE_DB_PORT || 6543),
  user: process.env.SUPABASE_DB_USER,
  password: process.env.SUPABASE_DB_PASSWORD,
  database: process.env.SUPABASE_DB_NAME || 'postgres',
  ssl: { rejectUnauthorized: false }
});

async function main() {
  await client.connect();
  try {
    const sql = `
      create table if not exists public.profiles (
        id uuid primary key,
        username text not null,
        display_name text not null,
        bio text default '' not null,
        reputation_points int default 0 not null,
        level int default 1 not null,
        avatar_url text,
        created_at timestamptz default now() not null,
        updated_at timestamptz default now() not null
      );
      create index if not exists profiles_username_idx on public.profiles (username);
      alter table public.profiles owner to postgres;
    `;
    await client.query(sql);
    console.log('✅ Tabela profiles criada/garantida.');
  } finally {
    await client.end();
  }
}

main().catch(err => { console.error('Erro ao criar tabela profiles:', err); process.exit(1); });