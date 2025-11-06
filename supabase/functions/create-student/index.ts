// Edge Function: create-student (produção)
// Cria usuário no Supabase Auth, atribui role 'student' e cria perfil
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

function corsHeaders(origin?: string) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'Content-Type': 'application/json',
  } as Record<string, string>;
}

serve(async (req) => {
  const origin = req.headers.get('origin') ?? '*';
  if (req.method === 'OPTIONS') {
    // Alguns navegadores exigem status 200 para preflight OK
    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders(origin), status: 200 });
  }

  try {
    const { email, password, name, phone, actorId } = await req.json();
    if (!email || !password) return new Response(JSON.stringify({ error: 'Email e senha são obrigatórios' }), { headers: corsHeaders(origin), status: 400 });
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passOk = typeof password === 'string' && password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
    if (!emailRegex.test(email)) return new Response(JSON.stringify({ error: 'Email inválido' }), { headers: corsHeaders(origin), status: 400 });
    if (!passOk) return new Response(JSON.stringify({ error: 'Senha não atende requisitos mínimos' }), { headers: corsHeaders(origin), status: 400 });

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? Deno.env.get('VITE_SUPABASE_URL');
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Supabase service configuration missing' }), { headers: corsHeaders(origin), status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'student', display_name: name, phone },
    });
    if (createErr) return new Response(JSON.stringify({ error: createErr.message || 'Erro ao criar usuário' }), { headers: corsHeaders(origin), status: 400 });
    const user = created.user;
    if (!user) return new Response(JSON.stringify({ error: 'Usuário não retornado pelo Supabase' }), { headers: corsHeaders(origin), status: 500 });

    const userId = user.id;
    const username = (email || '').split('@')[0];

    // Criar perfil primeiro (FK de user_roles referencia profiles.id)
    const { error: profileErr } = await admin.from('profiles').insert([{ id: userId, username, display_name: name || username, bio: 'Aluno criado via admin', reputation_points: 0, level: 1, avatar_url: null }]);
    if (profileErr) return new Response(JSON.stringify({ error: `Erro ao criar perfil: ${profileErr.message}` }), { headers: corsHeaders(origin), status: 500 });

    // Depois atribuir role
    const { error: roleErr } = await admin.from('user_roles').insert([{ user_id: userId, role: 'student' }]);
    if (roleErr) return new Response(JSON.stringify({ error: `Erro ao atribuir role: ${roleErr.message}` }), { headers: corsHeaders(origin), status: 500 });

    try {
      await admin.from('audit_logs').insert([{ action: 'admin_create_student', actor_id: actorId ?? null, entity_type: 'user', entity_id: userId, payload: { email, phone } }]);
    } catch (_) {}

    return new Response(JSON.stringify({ id: userId, email, name: name || username, username }), { headers: corsHeaders(origin), status: 201 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Erro interno' }), { headers: corsHeaders(), status: 500 });
  }
});