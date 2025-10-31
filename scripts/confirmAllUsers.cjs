const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function confirmAllUsers() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Confirmando emails de todos os usuários...');
    
    // Buscar todos os usuários
    const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
    
    if (userError) {
      console.error('Erro ao buscar usuários:', userError);
      return;
    }

    console.log(`Encontrados ${userData.users.length} usuários`);

    for (const user of userData.users) {
      console.log(`\nProcessando usuário: ${user.email}`);
      console.log(`Email confirmado antes: ${user.email_confirmed}`);
      
      // Confirmar o email do usuário
      const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(
        user.id,
        { 
          email_confirm: true,
          user_metadata: user.user_metadata || {}
        }
      );

      if (updateError) {
        console.error(`Erro ao confirmar email de ${user.email}:`, updateError);
      } else {
        console.log(`Email confirmado para ${user.email}: ${updateData.user.email_confirmed}`);
      }
    }

    // Verificar status final
    console.log('\n=== VERIFICAÇÃO FINAL ===');
    const { data: finalData, error: finalError } = await supabase.auth.admin.listUsers();
    
    if (finalError) {
      console.error('Erro ao verificar status final:', finalError);
      return;
    }

    console.log('Status final dos usuários:');
    finalData.users.forEach(user => {
      console.log(`- ${user.email} (confirmado: ${user.email_confirmed})`);
    });

    // Testar login com os usuários de teste
    console.log('\n=== TESTANDO LOGIN ===');
    
    const testUsers = [
      { email: 'usuario1@teste.com', password: 'Senha123@' },
      { email: 'usuario2@teste.com', password: 'Senha123@' },
      { email: 'aluno@teste.com', password: 'Senha123@' },
      { email: 'mentoriapixsilva@gmail.com', password: '91189127Gil@' }
    ];

    for (const testUser of testUsers) {
      console.log(`\nTestando login: ${testUser.email}`);
      
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email: testUser.email,
        password: testUser.password
      });

      if (loginError) {
        console.error(`Erro no login de ${testUser.email}:`, loginError.message);
      } else {
        console.log(`Login OK: ${testUser.email}`);
        console.log(`Perfil: ${loginData.user.user_metadata?.display_name || 'Sem nome'}`);
        
        // Fazer logout para testar o próximo
        await supabase.auth.signOut();
      }
    }
    
  } catch (error) {
    console.error('Erro ao confirmar usuários:', error);
  }
}

confirmAllUsers();