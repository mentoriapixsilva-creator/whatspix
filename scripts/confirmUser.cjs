const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TARGET_EMAIL = (process.env.TARGET_EMAIL || 'guiifrankdev@gmail.com').toLowerCase();

async function confirmUser() {
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltam variáveis: VITE_SUPABASE_URL/SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  console.log('🔎 Buscando usuário por email:', TARGET_EMAIL);
  const { data, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('❌ Erro ao listar usuários:', listErr);
    process.exit(1);
  }

  const user = data.users.find(u => (u.email || '').toLowerCase() === TARGET_EMAIL);
  if (!user) {
    console.error('❌ Usuário não encontrado em auth.users:', TARGET_EMAIL);
    process.exit(1);
  }

  console.log('👤 Usuário:', user.id);
  if (user.email_confirmed_at) {
    console.log('ℹ️ Usuário já está confirmado em:', user.email_confirmed_at);
    return;
  }

  console.log('✅ Confirmando email via Admin API...');
  const { data: updated, error: updErr } = await supabase.auth.admin.updateUserById(user.id, { email_confirm: true });
  if (updErr) {
    console.error('❌ Erro ao confirmar usuário:', updErr);
    process.exit(1);
  }

  console.log('🎉 Email confirmado com sucesso para:', updated.user.email);
}

confirmUser().catch(err => { console.error('Erro geral:', err); process.exit(1); });