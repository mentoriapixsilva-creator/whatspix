const { createClient } = require('@supabase/supabase-js');

// Configurar cliente Supabase
const supabaseUrl = 'https://slewenpfhdpawfvqddxe.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNsZXdlbnBmaGRwYXdmdnFkZHhlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1Mzg4MjksImV4cCI6MjA3NzExNDgyOX0.m5xq-cGDiXlvxBJy0rkBRTqyr6kOcuAqZzJEkn0xr5M';

const supabase = createClient(supabaseUrl, supabaseKey);

async function loginAndCheck() {
  try {
    console.log('Fazendo login...');

    // Fazer login
    const { data: { user }, error: loginError } = await supabase.auth.signInWithPassword({
      email: 'mentoriapixsilva@gmail.com',
      password: '91189127Gil@'
    });

    if (loginError) {
      console.error('Erro ao fazer login:', loginError);
      return;
    }

    console.log('Login realizado com sucesso:', {
      user_id: user.id,
      email: user.email,
      created_at: user.created_at
    });

    // Verificar perfil
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Erro ao buscar perfil:', profileError);

      // Se o perfil não existir, criar um novo
      if (profileError.code === 'PGRST116') {
        console.log('Criando novo perfil...');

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
      }
      return;
    }

    console.log('Perfil encontrado:', profile);

  } catch (error) {
    console.error('Erro durante o processo:', error);
  }
}

loginAndCheck();