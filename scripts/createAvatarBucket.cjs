#!/usr/bin/env node
// Cria o bucket "avatars" no Supabase usando a service role key
// Requer variáveis no ambiente: SUPABASE_SERVICE_ROLE_KEY e SUPABASE_URL

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`Variável de ambiente faltando: ${name}`);
    process.exit(1);
  }
  return v;
}

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Variável de ambiente faltando: SUPABASE_SERVICE_ROLE_KEY');
  console.error('Defina SUPABASE_SERVICE_ROLE_KEY no .env ou no ambiente e tente novamente.');
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function ensureBucket(name, options) {
  try {
    // Tenta criar; se já existir, ignora o erro
    const { error } = await supabaseAdmin.storage.createBucket(name, options);
    if (error) {
      if (/already exists/i.test(error.message || '')) {
        console.log(`✅ Bucket ${name} já existe`);
        return;
      }
      throw error;
    }
    console.log(`✅ Bucket ${name} criado com sucesso`);
  } catch (err) {
    console.error(`❌ Erro ao criar bucket ${name}:`, err.message || err);
    process.exit(1);
  }
}

async function main() {
  console.log('📦 Criando bucket "avatars" no Supabase…');
  await ensureBucket('avatars', {
    public: true,
    fileSizeLimit: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
  });

  // Lista buckets para confirmar
  try {
    const { data, error } = await supabaseAdmin.storage.listBuckets();
    if (error) {
      console.warn('ℹ️ Bucket criado, mas não foi possível listar buckets:', error.message || error);
    } else {
      const names = (data || []).map(b => b.name);
      console.log('📦 Buckets atuais:', names.join(', '));
    }
  } catch {}

  console.log('🎉 Provisionamento do bucket "avatars" concluído.');
}

main().catch(err => {
  console.error('💥 Erro inesperado:', err);
  process.exit(1);
});