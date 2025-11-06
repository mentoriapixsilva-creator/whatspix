#!/usr/bin/env node
// Valida login do admin via Supabase Auth usando a ANON key
const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function validateAdminLogin() {
  if (!supabaseUrl || !anonKey) {
    console.error('Faltam variáveis: VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY');
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Defina VITE_ADMIN_EMAIL e ADMIN_PASSWORD no .env para validar login.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  console.log(`🔐 Testando login para ${ADMIN_EMAIL} ...`);
  const { data, error } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  if (error) {
    console.error('❌ Falha no login:', error.message);
    process.exit(1);
  }
  const user = data.user;
  console.log('✅ Login bem-sucedido. User ID:', user.id);

  // Verificar papel admin via tabela user_roles
  try {
    const { data: roles, error: roleErr } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    if (roleErr) {
      console.warn('⚠️ Não foi possível consultar user_roles:', roleErr.message);
    }
    const isAdmin = !!roles?.some(r => r.role === 'admin');
    console.log('🔎 Papel detectado:', isAdmin ? 'admin' : 'user');
  } catch (e) {
    console.warn('⚠️ Erro ao verificar roles:', e?.message);
  }

  console.log('🏁 Validação de login concluída com sucesso.');
}

validateAdminLogin().catch(err => {
  console.error('Erro inesperado ao validar login:', err);
  process.exit(1);
});