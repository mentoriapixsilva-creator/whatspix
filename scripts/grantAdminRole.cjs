const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function grantAdminRole(email) {
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    console.log(`Procurando usuário por email: ${email} ...`);
    const { data: users, error: listErr } = await supabase.auth.admin.listUsers();
    if (listErr) throw listErr;

    const user = users.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase());
    if (!user) {
      console.error('Usuário não encontrado.');
      process.exit(1);
    }
    console.log(`Usuário encontrado: ${user.id}`);

    // Upsert no perfil se necessário
    const { error: profileErr } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        username: 'admin',
        display_name: 'Administrador',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    if (profileErr && profileErr.message && !profileErr.message.includes('duplicate')) {
      console.warn('Aviso ao criar/atualizar perfil:', profileErr.message);
    }

    // Conceder papel admin
    console.log('Concedendo papel admin ...');
    const { error: roleErr } = await supabase
      .from('user_roles')
      .upsert({ user_id: user.id, role: 'admin', granted_at: new Date().toISOString() }, { onConflict: 'user_id,role' });
    if (roleErr) throw roleErr;
    console.log('✅ Papel admin concedido com sucesso.');
  } catch (err) {
    console.error('Erro ao conceder papel admin:', err);
    process.exit(1);
  }
}

const emailArg = process.argv[2] || 'mentoriapixsilva@gmail.com';
grantAdminRole(emailArg);