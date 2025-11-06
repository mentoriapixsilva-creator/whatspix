const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function resetAdminPassword() {
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Defina VITE_ADMIN_EMAIL e ADMIN_PASSWORD no .env para resetar a senha.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  console.log('🔎 Buscando usuário admin:', ADMIN_EMAIL);
  const { data, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Erro ao listar usuários:', listErr);
    process.exit(1);
  }
  const admin = data.users.find(u => (u.email || '').toLowerCase() === ADMIN_EMAIL);
  if (!admin) {
    console.error('Usuário admin não encontrado. Crie primeiro com scripts/createAdmin.cjs');
    process.exit(1);
  }
  console.log('👤 Admin ID:', admin.id);

  console.log('🔐 Atualizando senha do admin…');
  const { data: upd, error: updErr } = await supabase.auth.admin.updateUserById(admin.id, { password: ADMIN_PASSWORD });
  if (updErr) {
    console.error('❌ Erro ao atualizar senha:', updErr);
    process.exit(1);
  }
  console.log('✅ Senha atualizada com sucesso para o usuário:', upd.user?.email);
}

resetAdminPassword().catch(err => {
  console.error('Falha ao resetar senha:', err);
  process.exit(1);
});