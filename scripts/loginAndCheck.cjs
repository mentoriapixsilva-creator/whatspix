const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Configurar cliente Supabase a partir do .env
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Faltam variáveis de ambiente: VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function loginAndCheck() {
  try {
    console.log('Fazendo login...');

    // Fazer login
    const email = process.env.TEST_EMAIL || 'mentoriapixsilva@gmail.com';
    const password = process.env.TEST_PASSWORD || '91189127Gil@';
    const { data: { user }, error: loginError } = await supabase.auth.signInWithPassword({ email, password });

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