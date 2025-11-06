const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function simpleHash(input) {
  try {
    const salted = `whatspix|${input}|salt`;
    return Buffer.from(salted, 'utf8').toString('base64');
  } catch {
    return input;
  }
}

async function seed() {
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Defina VITE_ADMIN_EMAIL e ADMIN_PASSWORD no .env para semear o admin.');
    process.exit(1);
  }
  const supabase = createClient(supabaseUrl, serviceKey);
  console.log('🌱 Inserindo/atualizando admin em simple_students:', ADMIN_EMAIL);
  const { data, error } = await supabase
    .from('simple_students')
    .upsert({
      email: ADMIN_EMAIL,
      name: 'Administrador',
      status: 'active',
      password_hash: simpleHash(ADMIN_PASSWORD)
    }, { onConflict: 'email' })
    .select();
  if (error) {
    console.error('❌ Erro ao upsert admin em simple_students:', error);
    process.exit(1);
  }
  console.log('✅ Admin semeado em simple_students:', data);
}

seed().catch(err => {
  console.error('Falha ao semear admin:', err);
  process.exit(1);
});