const { createClient } = require('@supabase/supabase-js');

// Configurar cliente Supabase
const supabaseUrl = 'https://xxxxxxxxxxxxxxxxxxxxxxxx.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2a3ZwdWZ0eGt4YnBxbmxwdmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDc0MjU2MDAsImV4cCI6MjAyMzAwMTYwMH0.JvuIeM9aUaF1e8qUukYXk7-9HGdG5dYo3c4_RA1T6Yk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUserState() {
  try {
    console.log('Verificando estado do usuário...');

    // Buscar sessão atual
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Erro ao buscar sessão:', sessionError);
      return;
    }

    if (!session) {
      console.log('Nenhuma sessão ativa encontrada');
      return;
    }

    console.log('Sessão encontrada:', {
      user_id: session.user.id,
      email: session.user.email,
      created_at: session.user.created_at
    });

    // Verificar perfil
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (profileError) {
      console.error('Erro ao buscar perfil:', profileError);
      return;
    }

    if (!profile) {
      console.log('Perfil não encontrado para o usuário');
    } else {
      console.log('Perfil encontrado:', profile);
    }

  } catch (error) {
    console.error('Erro durante a verificação:', error);
  }
}

checkUserState();