const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function verifyAdminCredentials() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Verificando credenciais do administrador...');
    
    // Primeiro, vamos tentar fazer login com as credenciais
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'mentoriapixsilva@gmail.com',
      password: '91189127Gil@'
    });

    if (error) {
      console.error('Erro ao fazer login:', error);
      
      // Vamos verificar se o usuário existe
      const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
      
      if (userError) {
        console.error('Erro ao buscar usuários:', userError);
        return;
      }

      // Encontrar o usuário admin pelo email
      const adminUser = userData.users.find(user => user.email === 'mentoriapixsilva@gmail.com');
      
      if (!adminUser) {
        console.error('Usuário admin não encontrado na lista de usuários!');
        console.log('Usuários encontrados:', userData.users.map(u => ({ email: u.email, id: u.id })));
        return;
      }

      console.log('Usuário admin encontrado:', adminUser.id);
      console.log('Email confirmado:', adminUser.email_confirmed);
      console.log('Data de criação:', adminUser.created_at);
      console.log('Último login:', adminUser.last_sign_in_at);
      
      // Tentar redefinir a senha do usuário
      console.log('\nTentando redefinir a senha do usuário...');
      const { data: resetData, error: resetError } = await supabase.auth.admin.updateUserById(
        adminUser.id,
        { 
          password: '91189127Gil@',
          email_confirm: true 
        }
      );

      if (resetError) {
        console.error('Erro ao redefinir senha:', resetError);
      } else {
        console.log('Senha redefinida com sucesso!');
        console.log('Tente fazer login novamente.');
      }
      
    } else {
      console.log('Login realizado com sucesso!');
      console.log('Usuário:', data.user);
      console.log('Sessão:', data.session);
      
      // Verificar o perfil
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        console.error('Erro ao buscar perfil:', profileError);
      } else {
        console.log('Perfil do usuário:', profile);
      }
    }
    
  } catch (error) {
    console.error('Erro ao verificar credenciais:', error);
  }
}

verifyAdminCredentials();