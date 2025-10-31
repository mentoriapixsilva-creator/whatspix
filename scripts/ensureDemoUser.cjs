const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' }); // Carrega variáveis de .env.local

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

// Validar configurações
if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas.');
  console.log('💡 Por favor, defina as variáveis `VITE_SUPABASE_URL` (ou `SUPABASE_URL`) e `SUPABASE_SERVICE_KEY` no seu arquivo `.env.local` ou no ambiente.');
  process.exit(1);
}

async function ensureDemoUser() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const demoEmail = 'whatspix@gmail.com';
  const demoPassword = 'Whatspix123';
  const demoUsername = 'whatspix_demo';
  const demoDisplayName = 'Usuário Demo WhatsPix';

  try {
    console.log(`Verificando e garantindo o usuário de demonstração: ${demoEmail}...`);

    let demoUser = null;

    // 1. Tentar listar usuários para encontrar o demoUser
    const { data: { users }, error: listUsersError } = await supabase.auth.admin.listUsers();
    if (listUsersError) {
      console.error('Erro ao listar usuários:', listUsersError);
      throw listUsersError;
    }
    demoUser = users.find(user => user.email === demoEmail);

    if (demoUser) {
      console.log(`Usuário ${demoEmail} encontrado (ID: ${demoUser.id}). Atualizando...`);
      // Se o usuário existe, garantir que o email esteja confirmado e a senha seja a correta
      const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(
        demoUser.id,
        {
          email: demoEmail, // Garante que o email está correto
          password: demoPassword,
          email_confirm: true,
          user_metadata: {
            username: demoUsername,
            display_name: demoDisplayName,
          }
        }
      );
      if (updateError) {
        console.error(`Erro ao atualizar usuário ${demoEmail}:`, updateError);
        throw updateError;
      }
      demoUser = updateData.user;
      console.log(`Usuário ${demoEmail} atualizado e email confirmado.`);
    } else {
      console.log(`Usuário ${demoEmail} não encontrado. Criando novo usuário...`);
      // Se o usuário não existe, criar um novo
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        email: demoEmail,
        password: demoPassword,
        email_confirm: true,
        user_metadata: {
          username: demoUsername,
          display_name: demoDisplayName,
        }
      });
      if (createError) {
        console.error(`Erro ao criar usuário ${demoEmail}:`, createError);
        throw createError;
      }
      demoUser = createData.user;
      console.log(`Usuário ${demoEmail} criado com sucesso (ID: ${demoUser.id}) e email confirmado.`);
    }

    // 2. Garantir que o perfil exista na tabela 'profiles'
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', demoUser.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') { // PGRST116 = No rows found
      console.error('Erro ao buscar perfil:', profileError);
      throw profileError;
    }

    if (profile) {
      console.log('Perfil do usuário demo já existe.');
    } else {
      console.log('Perfil do usuário demo não encontrado. Criando...');
      const { error: createProfileError } = await supabase
        .from('profiles')
        .insert([{
          id: demoUser.id,
          username: demoUsername,
          display_name: demoDisplayName,
          bio: 'Conta de demonstração para o Gil WhatsPix',
          reputation_points: 100,
          level: 1,
          role: 'user', // Definir como 'user' por padrão
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);
      if (createProfileError) {
        console.error('Erro ao criar perfil:', createProfileError);
        throw createProfileError;
      }
      console.log('Perfil do usuário demo criado com sucesso!');
    }

    console.log('\n✅ Configuração do usuário de demonstração concluída!');
    console.log(`Credenciais: Email: ${demoEmail} | Senha: ${demoPassword}`);

  } catch (error) {
    console.error('❌ Falha no processo de garantia do usuário demo:', error);
  }
}

ensureDemoUser();