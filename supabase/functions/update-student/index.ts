// Edge Function: update-student (produção)
// Atualiza senha (Auth) e nome de exibição (profiles.display_name) de um aluno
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
    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders(origin), status: 200 });
  }

  try {
    const { userId, password, name, actorId } = await req.json();
    if (!userId || typeof userId !== 'string') {
      return new Response(JSON.stringify({ error: 'userId é obrigatório' }), { headers: corsHeaders(origin), status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? Deno.env.get('VITE_SUPABASE_URL');
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Supabase service configuration missing' }), { headers: corsHeaders(origin), status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    // Atualizar senha, se fornecida
    if (typeof password === 'string' && password.length > 0) {
      const passOk = password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
      if (!passOk) return new Response(JSON.stringify({ error: 'Senha não atende requisitos mínimos' }), { headers: corsHeaders(origin), status: 400 });
      const { error: upErr } = await admin.auth.admin.updateUserById(userId, { password });
      if (upErr) return new Response(JSON.stringify({ error: upErr.message || 'Erro ao atualizar senha' }), { headers: corsHeaders(origin), status: 400 });
    }

    // Atualizar nome (display_name) no perfil, se fornecido
    if (typeof name === 'string' && name.trim().length > 0) {
      const { error: profErr } = await admin
        .from('profiles')
        .update({ display_name: name, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (profErr) return new Response(JSON.stringify({ error: profErr.message || 'Erro ao atualizar perfil' }), { headers: corsHeaders(origin), status: 400 });
    }

    try {
      await admin
        .from('audit_logs')
        .insert([{ action: 'admin_update_student', actor_id: actorId ?? null, entity_type: 'user', entity_id: userId, payload: { updated_name: !!name, updated_password: !!password } }]);
    } catch (_) {}

    return new Response(JSON.stringify({ id: userId, updated: true }), { headers: corsHeaders(origin), status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Erro interno' }), { headers: corsHeaders(), status: 500 });
  }
});