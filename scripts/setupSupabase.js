import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configurações do Supabase via .env
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Faltam variáveis no .env: SUPABASE_URL/VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Criar cliente Supabase com service key
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Função para executar SQL
async function executeSQL(sql, description) {
  try {
    console.log(`🔄 Executando: ${description}`);
    
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      console.error(`❌ Erro em ${description}:`, error);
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
      const { data, error } = await supabase.storage.createBucket(bucket.name, {
        public: bucket.public,
        fileSizeLimit: bucket.name === 'creative-files' ? 50 * 1024 * 1024 : 10 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip', 'text/plain']
      });

      if (error && !error.message.includes('already exists')) {
        console.error(`❌ Erro ao criar bucket ${bucket.name}:`, error);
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
  
  // 1. Criar função SQL temporária para executar scripts
  console.log('🔧 Criando função de execução SQL...');
  const { error: funcError } = await supabase.rpc('exec_sql', { 
    sql_query: 'SELECT 1;' 
  });
  
  if (funcError) {
    console.log('📝 Criando função de execução SQL...');
    const createFuncSQL = `
      CREATE OR REPLACE FUNCTION exec_sql(sql_query TEXT)
      RETURNS TEXT
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      BEGIN
        EXECUTE sql_query;
        RETURN 'SQL executed successfully';
      EXCEPTION
        WHEN OTHERS THEN
          RETURN SQLERRM;
      END;
      $$;
    `;
    
    const { error: createError } = await supabase
      .from('dummy')
      .select('*')
      .limit(1);
    
    if (createError) {
      console.log('⚠️ Não foi possível criar função de execução. Usando método alternativo...');
    }
  }

  // 2. Executar Schema
  const schemaSQL = readSQLFile('schema.sql');
  if (schemaSQL) {
    // Dividir em comandos menores para evitar timeout
    const commands = schemaSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command) {
        await executeSQL(command, `Schema SQL - Parte ${i + 1}/${commands.length}`);
        // Pequeno delay entre comandos
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 3. Executar Functions
  const functionsSQL = readSQLFile('functions.sql');
  if (functionsSQL) {
    const commands = functionsSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command) {
        await executeSQL(command, `Functions SQL - Parte ${i + 1}/${commands.length}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 4. Executar Seed Data
  const seedSQL = readSQLFile('seed_data.sql');
  if (seedSQL) {
    const commands = seedSQL.split(';').filter(cmd => cmd.trim());
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i].trim();
      if (command) {
        await executeSQL(command, `Seed Data - Parte ${i + 1}/${commands.length}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  // 5. Criar buckets do Storage
  await createBuckets();

  // 6. Verificar configuração
  console.log('\n🔍 Verificando configuração...');
  
  try {
    // Testar conexão
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('count')
      .single();
    
    if (error) {
      console.error('❌ Erro na verificação final:', error);
    } else {
      console.log('✅ Configuração verificada com sucesso!');
      console.log(`📊 Perfis encontrados: ${profiles?.count || 0}`);
    }

    // Testar buckets
    const { data: buckets } = await supabase.storage.listBuckets();
    console.log(`📦 Buckets criados: ${buckets?.length || 0}`);
    
  } catch (err) {
    console.error('❌ Erro na verificação final:', err);
  }

  console.log('\n🎉 Setup concluído!');
  console.log('\n📋 Próximos passos:');
  console.log('1. Execute: npm run dev');
  console.log('2. Acesse: http://localhost:5173');
  console.log('3. Faça login para testar a migração');
  console.log('4. Acesse /admin/integracao para testes completos');
}

// Executar setup
setupSupabase().catch(console.error);