const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function fixAdminUser() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Corrigindo usuário administrador...');
    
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
    console.log('Email confirmado antes:', adminUser.email_confirmed);

    // Atualizar o usuário confirmando o email e redefinindo a senha
    const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(
      adminUser.id,
      { 
        email: 'mentoriapixsilva@gmail.com',
        password: '91189127Gil@',
        email_confirm: true,
        user_metadata: {
          username: 'admin',
          display_name: 'Administrador'
        }
      }
    );

    if (updateError) {
      console.error('Erro ao atualizar usuário:', updateError);
      return;
    }

    console.log('Usuário atualizado com sucesso!');
    console.log('Email confirmado:', updateData.user.email_confirmed);

    // Tentar fazer login novamente
    console.log('\nTentando fazer login...');
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email: 'mentoriapixsilva@gmail.com',
      password: '91189127Gil@'
    });

    if (loginError) {
      console.error('Erro ao fazer login após atualização:', loginError);
    } else {
      console.log('Login realizado com sucesso!');
      console.log('Usuário:', loginData.user.email);
      console.log('Sessão ativa:', !!loginData.session);
    }
    
  } catch (error) {
    console.error('Erro ao corrigir usuário administrador:', error);
  }
}

fixAdminUser();