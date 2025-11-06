require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || '').toLowerCase();

if (!supabaseUrl || !serviceKey) {
  console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL/SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function ensureProfile(user) {
  const username = (user.email || '').split('@')[0] || user.id.slice(0, 8);
  const displayName = user.user_metadata?.display_name || username;

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile && !profileErr) {
    return { created: false, profile };
  }

  if (profileErr && profileErr.code !== 'PGRST116') {
    throw new Error(`Erro ao consultar perfil: ${profileErr.message}`);
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('profiles')
    .insert([{ id: user.id, username, display_name: displayName, bio: 'Conta criada automaticamente', reputation_points: 0, level: 1, avatar_url: null }])
    .select()
    .single();

  if (insertErr) {
    throw new Error(`Erro ao criar perfil: ${insertErr.message}`);
  }

  return { created: true, profile: inserted };
}

async function ensureRole(user) {
  const targetRole = (user.email?.toLowerCase() === ADMIN_EMAIL) ? 'admin' : (user.user_metadata?.role || 'student');

  const { data: roles, error: rolesErr } = await supabase
    .from('user_roles')
    .select('*')
    .eq('user_id', user.id);

  if (rolesErr) {
    throw new Error(`Erro ao consultar roles: ${rolesErr.message}`);
  }

  const hasRole = roles?.some(r => r.role === targetRole);
  if (hasRole) {
    return { created: false, role: targetRole };
  }

  const { error: insertErr } = await supabase
    .from('user_roles')
    .insert([{ user_id: user.id, role: targetRole }]);

  if (insertErr) {
    throw new Error(`Erro ao atribuir role: ${insertErr.message}`);
  }

  return { created: true, role: targetRole };
}

async function main() {
  console.log('🔎 Listando usuários no Supabase Auth...');
  const { data: usersData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Erro ao listar usuários:', listErr);
    process.exit(1);
  }

  const users = usersData?.users || [];
  if (users.length === 0) {
    console.log('Nenhum usuário encontrado.');
    return;
  }

  let fixedCount = 0;
  for (const user of users) {
    try {
      console.log(`\n➡️  Verificando usuário: ${user.email} (id=${user.id})`);
      const prof = await ensureProfile(user);
      console.log(prof.created ? '✅ Perfil criado' : 'ℹ️ Perfil já existia');

      const role = await ensureRole(user);
      console.log(role.created ? `✅ Role atribuída: ${role.role}` : `ℹ️ Role já existia: ${role.role}`);

      if (prof.created || role.created) fixedCount++;
    } catch (err) {
      console.error(`❌ Falha ao corrigir ${user.email}:`, err.message);
    }
  }

  console.log(`\n🏁 Concluído. Usuários corrigidos: ${fixedCount}/${users.length}`);
}

main().catch(err => { console.error('Erro geral:', err); process.exit(1); });