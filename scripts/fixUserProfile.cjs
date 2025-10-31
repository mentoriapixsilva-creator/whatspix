require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function fixUserProfile() {
  try {
    console.log('Verificando e corrigindo perfil do usuário...');

    // Buscar usuário atual
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.error('Erro ao buscar usuário:', userError);
      return;
    }

    if (!user) {
      console.error('Nenhum usuário encontrado');
      return;
    }

    console.log('Usuário encontrado:', user.id);

    // Verificar se o perfil existe
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Erro ao buscar perfil:', profileError);
    }

    if (!profile) {
      console.log('Perfil não encontrado. Criando novo perfil...');

      // Criar novo perfil
      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert([{
          id: user.id,
          username: user.email.split('@')[0],
          display_name: user.email.split('@')[0],
          bio: '',
          reputation_points: 0,
          level: 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (createError) {
        console.error('Erro ao criar perfil:', createError);
        return;
      }

      console.log('Novo perfil criado:', newProfile);
    } else {
      console.log('Perfil encontrado:', profile);
    }

    console.log('Processo concluído!');
  } catch (error) {
    console.error('Erro durante o processo:', error);
  }
}

fixUserProfile();