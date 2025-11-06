const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Configurações do Supabase via .env
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Faltam variáveis no .env: SUPABASE_URL/VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Criar cliente Supabase com service key
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Função para executar SQL via REST API
async function executeSQL(sql, description) {
  try {
    console.log(`🔄 Executando: ${description}`);
    
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'apikey': supabaseServiceKey
      },
      body: JSON.stringify({ sql_query: sql })
    });
    
    if (!response.ok) {
      console.error(`❌ Erro em ${description}:`, await response.text());
      return false;
    }
    
    console.log(`✅ Concluído: ${description}`);
    return true;
  } catch (err) {
    console.error(`💥 Erro ao executar ${description}:`, err);
    return false;
  }
}

// Função para ler arquivo SQL
function readSQLFile(filename) {
  try {
    const filePath = path.join(__dirname, '..', 'database', filename);
    return fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    console.error(`❌ Erro ao ler arquivo ${filename}:`, err);
    return null;
  }
}

// Função para criar buckets do Storage
async function createBuckets() {
  console.log('📦 Configurando buckets do Storage...');
  
  const buckets = [
    { name: 'avatars', public: true },
    { name: 'course-thumbnails', public: true },
    { name: 'lesson-materials', public: false },
    { name: 'creative-files', public: true },
    { name: 'offer-attachments', public: true }
  ];

  for (const bucket of buckets) {
    try {
      const response = await fetch(`${supabaseUrl}/storage/v1/bucket/${bucket.name}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'apikey': supabaseServiceKey
        },
        body: JSON.stringify({
          name: bucket.name,
          public: bucket.public,
          fileSizeLimit: bucket.name === 'creative-files' ? 52428800 : 10485760,
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip', 'text/plain']
        })
      });
      
      if (!response.ok && !response.statusText.includes('Already Exists')) {
        console.error(`❌ Erro ao criar bucket ${bucket.name}:`, await response.text());
      } else {
        console.log(`✅ Bucket ${bucket.name} criado com sucesso`);
      }
    } catch (err) {
      console.error(`💥 Erro ao criar bucket ${bucket.name}:`, err);
    }
  }
}

// Função principal de setup
async function setupSupabase() {
  console.log('🚀 Iniciando setup automático do Supabase...\n');
  
  // 1. Executar Schema
  console.log('📋 Executando schema.sql...');
  const schemaSQL = readSQLFile('schema.sql');
  if (schemaSQL) {
    // Dividir em comandos menores para evitar timeout
    const commands = schemaSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command && !command.startsWith('--')) {
        await executeSQL(command, `Schema SQL - Parte ${i + 1}/${commands.length}`);
        // Pequeno delay entre comandos
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 2. Executar Functions
  console.log('⚙️ Executando functions.sql...');
  const functionsSQL = readSQLFile('functions.sql');
  if (functionsSQL) {
    const commands = functionsSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command && !command.startsWith('--')) {
        await executeSQL(command, `Functions SQL - Parte ${i + 1}/${commands.length}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 3. Executar Seed Data
  console.log('🌱 Executando seed_data.sql...');
  const seedSQL = readSQLFile('seed_data.sql');
  if (seedSQL) {
    const commands = seedSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command && !command.startsWith('--')) {
        await executeSQL(command, `Seed Data - Parte ${i + 1}/${commands.length}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 4. Criar buckets do Storage
  await createBuckets();

  // 5. Verificar configuração
  console.log('\n🔍 Verificando configuração...');
  
  try {
    // Testar conexão
    const response = await fetch(`${supabaseUrl}/rest/v1/profiles?select=count&limit=1`, {
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'apikey': supabaseServiceKey
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Configuração verificada com sucesso!');
      console.log(`📊 API funcionando corretamente`);
    } else {
      console.error('❌ Erro na verificação final:', await response.text());
    }

    // Testar buckets
    const bucketsResponse = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'apikey': supabaseServiceKey
      }
    });
    
    if (bucketsResponse.ok) {
      const buckets = await bucketsResponse.json();
      console.log(`📦 Buckets criados: ${buckets.length}`);
    }
    
  } catch (err) {
    console.error('❌ Erro na verificação final:', err);
  }

  console.log('\n🎉 Setup concluído!');
  console.log('\n📋 Próximos passos:');
  console.log('1. Execute: npm run dev');
  console.log('2. Acesse: http://localhost:5173');
  console.log('3. Faça login para testar a migração');
  console.log('4. Acesse /admin/integracao para testes completos');
  console.log('\n📖 Para mais detalhes, consulte SETUP_GUIDE.md');
}

// Executar setup
setupSupabase().catch(console.error);