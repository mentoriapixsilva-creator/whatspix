// Edge Function: delete-student (produção)
// Remove usuário do Supabase Auth e limpa dados associados quando aplicável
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
    const { userId, actorId } = await req.json();
    if (!userId || typeof userId !== 'string') {
      return new Response(JSON.stringify({ error: 'userId é obrigatório' }), { headers: corsHeaders(origin), status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? Deno.env.get('VITE_SUPABASE_URL');
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Supabase service configuration missing' }), { headers: corsHeaders(origin), status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    // Primeiro: remover atribuições e dados relacionados (best effort)
    try {
      await admin.from('student_offers').delete().eq('user_id', userId);
    } catch (_) {}
    try {
      await admin.from('user_roles').delete().eq('user_id', userId);
    } catch (_) {}
    try {
      await admin.from('profiles').delete().eq('id', userId);
    } catch (_) {}

    // Depois: deletar do Auth
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) {
      return new Response(JSON.stringify({ error: delErr.message || 'Erro ao deletar usuário' }), { headers: corsHeaders(origin), status: 400 });
    }

    try {
      await admin.from('audit_logs').insert([{ action: 'admin_delete_student', actor_id: actorId ?? null, entity_type: 'user', entity_id: userId }]);
    } catch (_) {}

    return new Response(JSON.stringify({ id: userId, status: 'deleted' }), { headers: corsHeaders(origin), status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Erro interno' }), { headers: corsHeaders(), status: 500 });
  }
});