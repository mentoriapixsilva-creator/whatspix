const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const host = process.env.SUPABASE_DB_HOST;
const port = Number(process.env.SUPABASE_DB_PORT || 6543);
const user = process.env.SUPABASE_DB_USER;
const password = process.env.SUPABASE_DB_PASSWORD;
const database = process.env.SUPABASE_DB_NAME || 'postgres';

if (!host || !user || !password) {
  console.error('Faltam variáveis de ambiente para conexão ao DB: SUPABASE_DB_HOST, SUPABASE_DB_USER, SUPABASE_DB_PASSWORD');
  process.exit(1);
}

const client = new Client({
  host,
  port,
  user,
  password,
  database,
  ssl: { rejectUnauthorized: false }
});

function readSQL(filename) {
  const filePath = path.join(__dirname, '..', 'database', filename);
  return fs.readFileSync(filePath, 'utf8');
}

async function executeBatch(sql, label) {
  // Split by semicolon while keeping statements reasonable
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s && !s.startsWith('--'));

  console.log(`\n🔄 Executando ${label} (${statements.length} comandos)...`);
  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await client.query(stmt);
      if ((i + 1) % 10 === 0 || i === statements.length - 1) {
        console.log(`✅ ${label}: ${i + 1}/${statements.length}`);
      }
    } catch (err) {
      console.error(`❌ Erro em ${label} [${i + 1}/${statements.length}]:`, err.message);
      console.error('⮑ SQL:', stmt.slice(0, 240), '...');
      throw err;
    }
  }
}

async function executeRaw(sql, label) {
  console.log(`\n🔄 Executando bloco RAW ${label}…`);
  try {
    await client.query(sql);
    console.log(`✅ ${label}: executado como bloco único`);
  } catch (err) {
    console.error(`❌ Erro em ${label} (RAW):`, err.message);
    throw err;
  }
}

async function main() {
  console.log('🚀 Conectando ao Postgres do Supabase (pooler)...');
  await client.connect();

  try {
    const schemaSQL = readSQL('schema.sql');
    const functionsSQL = readSQL('functions.sql');
    const seedSQL = readSQL('seed_data.sql');
    const securityFixes = readSQL('apply_security_fixes.sql');

    // Executar schema como bloco único para manter ordem entre CREATE TABLE e índices
    await executeRaw(schemaSQL, 'schema.sql');
    await executeRaw(functionsSQL, 'functions.sql');
    await executeBatch(seedSQL, 'seed_data.sql');
    await executeRaw(securityFixes, 'apply_security_fixes.sql');

    console.log('\n🎉 Banco configurado com sucesso.');
  } finally {
    await client.end();
  }
}

main().catch(err => {
  console.error('💥 Falha geral ao aplicar SQL:', err);
  process.exit(1);
});