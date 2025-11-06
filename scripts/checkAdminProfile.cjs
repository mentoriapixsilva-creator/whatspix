const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function checkAdminProfile() {
  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Verificando usuário administrador...');
    
    // Buscar usuário pelo email
    const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
    
    if (userError) {
      console.error('Erro ao buscar usuários:', userError);
      return;
    }

    // Encontrar o usuário admin pelo email
    const adminUser = userData.users.find(user => user.email === 'mentoriapixsilva@gmail.com');
    
    if (!adminUser) {
      console.error('Usuário admin não encontrado!');
      return;
    }

    console.log('Usuário admin encontrado:', adminUser.id);

    // Verificar se o perfil existe
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', adminUser.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Erro ao buscar perfil:', profileError);
      return;
    }

    if (profile) {
      console.log('Perfil do admin já existe!');
      console.log('Perfil:', profile);
    } else {
      console.log('Perfil não encontrado, criando...');
      
      // Criar perfil na tabela profiles
      const { error: createError } = await supabase
        .from('profiles')
        .insert([{
          id: adminUser.id,
          username: 'admin',
          display_name: 'Administrador',
          bio: 'Administrador principal do Gil WhatsPix',
          reputation_points: 1000,
          level: 10,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);

      if (createError) {
        console.error('Erro ao criar perfil:', createError);
        return;
      }

      console.log('Perfil criado com sucesso!');
    }
    
    console.log('Verificação concluída!');
    console.log('Email: mentoriapixsilva@gmail.com');
    console.log('Senha: 91189127Gil@');
    console.log('ID do usuário:', adminUser.id);
    
  } catch (error) {
    console.error('Erro ao verificar perfil do administrador:', error);
  }
}

checkAdminProfile();