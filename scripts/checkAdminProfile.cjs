const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function checkAdminProfile() {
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