const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTUzODgzMCwiZXhwIjoyMDc3MTE0ODMwfQ.bOazU0eXtdvW0jQH7FxidGYw0dh_rmTbNViXUXXUhzs';

async function createTestUsers() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  try {
    console.log('Criando usuários de teste...');
    
    // Lista de usuários de teste
    const testUsers = [
      {
        email: 'usuario1@teste.com',
        password: 'Senha123@',
        username: 'usuario1',
        display_name: 'Usuário Teste 1'
      },
      {
        email: 'usuario2@teste.com',
        password: 'Senha123@',
        username: 'usuario2',
        display_name: 'Usuário Teste 2'
      },
      {
        email: 'aluno@teste.com',
        password: 'Senha123@',
        username: 'aluno',
        display_name: 'Aluno Teste'
      }
    ];

    for (const user of testUsers) {
      console.log(`\nCriando usuário: ${user.email}`);
      
      // Criar usuário na tabela auth.users
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          username: user.username,
          display_name: user.display_name
        }
      });

      if (authError) {
        if (authError.message.includes('already been registered')) {
          console.log(`Usuário ${user.email} já existe.`);
        } else {
          console.error(`Erro ao criar usuário ${user.email}:`, authError);
        }
        continue;
      }

      console.log(`Usuário auth criado: ${authData.user.id}`);

      // Criar perfil na tabela profiles
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          id: authData.user.id,
          username: user.username,
          display_name: user.display_name,
          bio: `Usuário de teste - ${user.display_name}`,
          reputation_points: 0,
          level: 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);

      if (profileError) {
        console.error(`Erro ao criar perfil para ${user.email}:`, profileError);
      } else {
        console.log(`Perfil criado para ${user.email}`);
      }
    }

    // Verificar todos os usuários criados
    console.log('\n=== VERIFICANDO USUÁRIOS CRIADOS ===');
    const { data: allUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error('Erro ao listar usuários:', listError);
      return;
    }

    console.log('Total de usuários:', allUsers.users.length);
    allUsers.users.forEach(user => {
      console.log(`- ${user.email} (confirmado: ${user.email_confirmed})`);
    });

    // Verificar perfis
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*');

    if (profilesError) {
      console.error('Erro ao buscar perfis:', profilesError);
    } else {
      console.log('\nTotal de perfis:', profiles.length);
      profiles.forEach(profile => {
        console.log(`- ${profile.username} (${profile.display_name})`);
      });
    }
    
    console.log('\n=== USUÁRIOS DE TESTE CRIADOS ===');
    console.log('Email: usuario1@teste.com | Senha: Senha123@');
    console.log('Email: usuario2@teste.com | Senha: Senha123@');
    console.log('Email: aluno@teste.com | Senha: Senha123@');
    console.log('Email: mentoriapixsilva@gmail.com | Senha: 91189127Gil@ (ADMIN)');
    
  } catch (error) {
    console.error('Erro ao criar usuários de teste:', error);
  }
}

createTestUsers();