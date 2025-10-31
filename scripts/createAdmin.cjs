const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

// Validar configurações
if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.log('💡 Defina as variáveis:');
  console.log('   export SUPABASE_URL=sua_url_aqui');
  console.log('   export SUPABASE_SERVICE_KEY=sua_chave_aqui');
  process.exit(1);
}

async function createAdminUser() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Criando usuário administrador...');
    
    // Criar usuário na tabela auth.users
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'mentoriapixsilva@gmail.com',
      password: '91189127Gil@',
      email_confirm: true,
      user_metadata: {
        username: 'admin',
        display_name: 'Administrador'
      }
    });

    if (authError) {
      console.error('Erro ao criar usuário auth:', authError);
      return;
    }

    console.log('Usuário auth criado com sucesso:', authData.user.id);

    // Criar perfil na tabela profiles
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([{
        id: authData.user.id,
        username: 'admin',
        display_name: 'Administrador',
        bio: 'Administrador principal do Gil WhatsPix',
        reputation_points: 1000,
        level: 10,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);

    if (profileError) {
      console.error('Erro ao criar perfil:', profileError);
      return;
    }

    console.log('Perfil criado com sucesso!');
    console.log('Usuário administrador criado com sucesso!');
    console.log('Email: mentoriapixsilva@gmail.com');
    console.log('Senha: 91189127Gil@');
    console.log('ID do usuário:', authData.user.id);
    
  } catch (error) {
    console.error('Erro ao criar usuário administrador:', error);
  }
}

createAdminUser();