// Edge Function: ensure-lesson-materials-bucket
// Verifica e cria o bucket 'lesson-materials' (privado) somente para administradores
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? Deno.env.get('VITE_SUPABASE_URL');
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Supabase service configuration missing' }), { headers: corsHeaders(origin), status: 500 });
    }

    // Autorização: requer usuário com role 'admin'
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
    if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing bearer token' }), { headers: corsHeaders(origin), status: 401 });
    }
    const token = authHeader.substring(7);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    // Verificar role do usuário
    const userClient = createClient(supabaseUrl, token, {
      global: {
        headers: { Authorization: `Bearer ${token}` }
      },
      auth: { autoRefreshToken: false, persistSession: false }
    } as any);

    const { data: me, error: meErr } = await userClient.auth.getUser();
    if (meErr || !me?.user) {
      return new Response(JSON.stringify({ error: 'Invalid user token' }), { headers: corsHeaders(origin), status: 401 });
    }
    const userId = me.user.id;

    const { data: roles, error: roleErr } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    if (roleErr) {
      return new Response(JSON.stringify({ error: 'Failed to validate roles' }), { headers: corsHeaders(origin), status: 500 });
    }
    const isAdmin = Array.isArray(roles) && roles.some((r: any) => r.role === 'admin');
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin only' }), { headers: corsHeaders(origin), status: 403 });
    }

    // Verificar buckets existentes
    const { data: buckets, error: listErr } = await admin.storage.listBuckets();
    if (listErr) {
      return new Response(JSON.stringify({ error: `Erro ao listar buckets: ${listErr.message}` }), { headers: corsHeaders(origin), status: 500 });
    }

    const exists = (buckets || []).some((b: any) => b.name === 'lesson-materials');
    if (!exists) {
      const { error: createErr } = await admin.storage.createBucket('lesson-materials', { public: false, fileSizeLimit: 50 * 1024 * 1024 });
      if (createErr) {
        return new Response(JSON.stringify({ error: `Erro ao criar bucket: ${createErr.message}` }), { headers: corsHeaders(origin), status: 500 });
      }
      try {
        await admin.from('audit_logs').insert([{ action: 'ensure_bucket_created', actor_id: userId, entity_type: 'storage_bucket', entity_id: null, payload: { name: 'lesson-materials', public: false } }]);
      } catch (_) {}
      return new Response(JSON.stringify({ ensured: true, created: true, bucket: 'lesson-materials' }), { headers: corsHeaders(origin), status: 201 });
    }

    return new Response(JSON.stringify({ ensured: true, created: false, bucket: 'lesson-materials' }), { headers: corsHeaders(origin), status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Erro interno' }), { headers: corsHeaders(), status: 500 });
  }
});