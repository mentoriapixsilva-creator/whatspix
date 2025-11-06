const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const ADMIN_EMAIL = process.env.VITE_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function createAdmin() {
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Defina VITE_ADMIN_EMAIL e ADMIN_PASSWORD no ambiente para criar o admin.');
    process.exit(1);
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  console.log('Criando usuário admin se não existir...', ADMIN_EMAIL);
  const { data: users, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Erro ao listar usuários:', listErr);
    process.exit(1);
  }
  const existing = users.users.find(u => u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  if (existing) {
    console.log('Admin já existe:', existing.id);
  } else {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: 'Administrador' }
    });
    if (createErr) {
      console.error('Erro ao criar admin:', createErr);
      process.exit(1);
    }
    console.log('Admin criado:', created.user.id);
  }

  // Garantir perfil na tabela profiles
  const userId = (existing?.id) || (await (async () => {
    const { data } = await supabase.auth.admin.listUsers();
    const admin = data.users.find(u => u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
    return admin?.id;
  })());

  if (!userId) {
    console.error('Não foi possível obter o ID do usuário admin.');
    process.exit(1);
  }

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (!profile || (profileErr && profileErr.code === 'PGRST116')) {
    console.log('Criando perfil do admin...');
    const { error: insertErr } = await supabase
      .from('profiles')
      .insert([{ id: userId, username: 'admin', display_name: 'Administrador', bio: 'Admin principal', reputation_points: 1000, level: 10, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (insertErr) {
      console.error('Erro ao criar perfil:', insertErr);
      process.exit(1);
    }
    console.log('Perfil admin criado com sucesso.');
  } else {
    console.log('Perfil admin já existe.');
  }
}

createAdmin().catch(err => {
  console.error('Falha ao criar admin:', err);
  process.exit(1);
});