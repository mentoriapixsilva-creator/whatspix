const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function updateAdminProfile() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Atualizando perfil do administrador...');
    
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

    // Verificar se já existe perfil para este usuário
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', adminUser.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Erro ao buscar perfil:', profileError);
      return;
    }

    if (existingProfile) {
      console.log('Perfil do admin já existe!');
      console.log('Perfil:', existingProfile);
    } else {
      // Buscar o perfil com username "admin" para ver a quem pertence
      const { data: adminProfile, error: adminProfileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', 'admin')
        .single();

      if (adminProfileError && adminProfileError.code !== 'PGRST116') {
        console.error('Erro ao buscar perfil admin:', adminProfileError);
        return;
      }

      if (adminProfile) {
        console.log('Perfil com username "admin" encontrado, pertence ao usuário:', adminProfile.id);
        
        // Atualizar o perfil para associar ao usuário admin correto
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            id: adminUser.id,
            display_name: 'Administrador',
            bio: 'Administrador principal do Gil WhatsPix',
            reputation_points: 1000,
            level: 10,
            updated_at: new Date().toISOString()
          })
          .eq('id', adminProfile.id);

        if (updateError) {
          console.error('Erro ao atualizar perfil:', updateError);
          return;
        }

        console.log('Perfil atualizado com sucesso!');
        console.log('Novo ID do perfil:', adminUser.id);
      } else {
        // Criar novo perfil com username diferente
        const { error: createError } = await supabase
          .from('profiles')
          .insert([{
            id: adminUser.id,
            username: 'mentoriapixsilva',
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
    }
    
    console.log('Atualização concluída!');
    console.log('Email: mentoriapixsilva@gmail.com');
    console.log('Senha: 91189127Gil@');
    console.log('ID do usuário:', adminUser.id);
    
  } catch (error) {
    console.error('Erro ao atualizar perfil do administrador:', error);
  }
}

updateAdminProfile();