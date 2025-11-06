#!/usr/bin/env node
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Carregar .env do projeto
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch {}

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || 'xbtspstgkxmoxkmyhggu';
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN || '';

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', shell: true, cwd: path.join(__dirname, '..'), ...opts });
  if (typeof res.status === 'number' && res.status !== 0) {
    console.error(`Command failed: ${cmd} ${args.join(' ')}`);
    process.exit(res.status);
  }
}

function main() {
  console.log('🚀 Deploy automático das Edge Functions (Supabase CLI via npx)');
  console.log('📦 Validando CLI...');
  run('npx', ['supabase@latest', '--version']);

  if (!ACCESS_TOKEN || ACCESS_TOKEN.length < 30) {
    console.error('❌ SUPABASE_ACCESS_TOKEN não encontrado no ambiente.');
    console.error('Defina SUPABASE_ACCESS_TOKEN no sistema ou em .env e execute novamente.');
    process.exit(1);
  }

  console.log('🔐 Login não-interativo...');
  run('npx', ['supabase@latest', 'login', '--token', ACCESS_TOKEN]);

  console.log('📤 Deploy create-student...');
  run('npx', ['supabase@latest', 'functions', 'deploy', 'create-student', '--project-ref', PROJECT_REF]);

  console.log('📤 Deploy update-student...');
  run('npx', ['supabase@latest', 'functions', 'deploy', 'update-student', '--project-ref', PROJECT_REF]);

  console.log('📤 Deploy delete-student...');
  run('npx', ['supabase@latest', 'functions', 'deploy', 'delete-student', '--project-ref', PROJECT_REF]);

  console.log('✅ Deploy concluído com sucesso.');
}

main();