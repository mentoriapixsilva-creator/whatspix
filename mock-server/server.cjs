const http = require('http');
const fs = require('fs');
const path = require('path');
// Carregar variáveis de ambiente do projeto (.env)
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch {}

const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'db.json');

function loadDB() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return { courses: [], modules: [], lessons: [], ...parsed };
  } catch {
    return { courses: [], modules: [], lessons: [] };
  }
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function uid(prefix) { return `${prefix}_${Math.random().toString(36).slice(2,10)}`; }

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const db = loadDB();

  // Routing
  if (url.pathname === '/api/health') return send(res, 200, { ok: true });

  // Admin: criar aluno (Supabase Admin)
  if (url.pathname === '/api/admin/create-student' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { email, password, name, phone, actorId } = body;
      const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!supabaseUrl || !serviceKey) {
        return send(res, 500, { error: 'Supabase service configuration missing' });
      }

      // Validações básicas
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const passOk = typeof password === 'string' && password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
      if (!emailRegex.test(email)) return send(res, 400, { error: 'Email inválido' });
      if (!passOk) return send(res, 400, { error: 'Senha não atende requisitos mínimos' });

      // Criar cliente admin dinamicamente
      const { createClient } = await import('@supabase/supabase-js');
      const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

      // Criar usuário no Supabase Auth
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { role: 'student', display_name: name, phone }
      });
      if (createErr) return send(res, 400, { error: createErr.message || 'Erro ao criar usuário' });
      const user = created.user;
      if (!user) return send(res, 500, { error: 'Usuário não retornado pelo Supabase' });

      const userId = user.id;
      const username = (email || '').split('@')[0];

      // Criar perfil básico
      const { error: profileErr } = await admin
        .from('profiles')
        .insert([{
          id: userId,
          username,
          display_name: name || username,
          bio: 'Aluno criado via admin',
          reputation_points: 0,
          level: 1,
          avatar_url: null,
        }]);
      if (profileErr) return send(res, 500, { error: `Erro ao criar perfil: ${profileErr.message}` });

      // Atribuir role "student" após existir profile (FK para profiles.id)
      const { error: roleErr } = await admin
        .from('user_roles')
        .insert([{ user_id: userId, role: 'student' }]);
      if (roleErr) return send(res, 500, { error: `Erro ao atribuir role: ${roleErr.message}` });

      // Registrar log em audit_logs
      try {
        await admin
          .from('audit_logs')
          .insert([{ action: 'admin_create_student', user_id: userId, details: { email, phone, actorId } }]);
      } catch {}

      return send(res, 201, { id: userId, email, name: name || username, username });
    } catch (err) {
      return send(res, 500, { error: err?.message || 'Erro interno' });
    }
  }

  // Admin: deletar aluno (Supabase Admin)
  if (url.pathname === '/api/admin/delete-student' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { userId, actorId } = body;
      if (!userId || typeof userId !== 'string') {
        return send(res, 400, { error: 'userId é obrigatório' });
      }

      const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!supabaseUrl || !serviceKey) {
        return send(res, 500, { error: 'Supabase service configuration missing' });
      }

      const { createClient } = await import('@supabase/supabase-js');
      const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

      // Remover relações (best effort)
      try { await admin.from('student_offers').delete().eq('user_id', userId); } catch {}
      try { await admin.from('user_roles').delete().eq('user_id', userId); } catch {}
      try { await admin.from('profiles').delete().eq('id', userId); } catch {}

      // Deletar do Auth
      const { error: delErr } = await admin.auth.admin.deleteUser(userId);
      if (delErr) {
        return send(res, 400, { error: delErr.message || 'Erro ao deletar usuário' });
      }

      try {
        await admin.from('audit_logs').insert([{ action: 'admin_delete_student', actor_id: actorId ?? null, entity_type: 'user', entity_id: userId }]);
      } catch {}

      return send(res, 200, { id: userId, status: 'deleted' });
    } catch (err) {
      return send(res, 500, { error: err?.message || 'Erro interno' });
    }
  }

  // Admin: atualizar aluno (ex.: redefinir senha, atualizar nome)
  if (url.pathname === '/api/admin/update-student' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { userId, password, name } = body;
      if (!userId || typeof userId !== 'string') {
        return send(res, 400, { error: 'userId é obrigatório' });
      }

      const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!supabaseUrl || !serviceKey) {
        return send(res, 500, { error: 'Supabase service configuration missing' });
      }

      const { createClient } = await import('@supabase/supabase-js');
      const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

      // Atualizar senha, se fornecida
      if (typeof password === 'string' && password.length > 0) {
        const passOk = password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
        if (!passOk) return send(res, 400, { error: 'Senha não atende requisitos mínimos' });
        const { error: upErr } = await admin.auth.admin.updateUserById(userId, { password });
        if (upErr) return send(res, 400, { error: upErr.message || 'Erro ao atualizar senha' });
      }

      // Atualizar nome (display_name) no perfil, se fornecido
      if (typeof name === 'string' && name.trim().length > 0) {
        const { error: profErr } = await admin
          .from('profiles')
          .update({ display_name: name, updated_at: new Date().toISOString() })
          .eq('id', userId);
        if (profErr) return send(res, 400, { error: profErr.message || 'Erro ao atualizar perfil' });
      }

      return send(res, 200, { id: userId, updated: true });
    } catch (err) {
      return send(res, 500, { error: err?.message || 'Erro interno' });
    }
  }

  // Courses
  if (url.pathname === '/api/courses' && req.method === 'GET') {
    return send(res, 200, db.courses);
  }
  if (url.pathname === '/api/courses' && req.method === 'POST') {
    const body = await parseBody(req);
    const course = { id: uid('course'), createdAt: new Date().toISOString(), ...body };
    db.courses.push(course);
    saveDB(db);
    return send(res, 201, course);
  }
  if (url.pathname.startsWith('/api/courses/') && req.method === 'PUT') {
    const id = url.pathname.split('/').pop();
    const body = await parseBody(req);
    const idx = db.courses.findIndex(c => c.id === id);
    if (idx === -1) return send(res, 404, { error: 'Course not found' });
    db.courses[idx] = { ...db.courses[idx], ...body };
    saveDB(db);
    return send(res, 200, db.courses[idx]);
  }
  if (url.pathname.startsWith('/api/courses/') && req.method === 'DELETE') {
    const id = url.pathname.split('/').pop();
    db.courses = db.courses.filter(c => c.id !== id);
    const moduleIds = db.modules.filter(m => m.courseId === id).map(m => m.id);
    db.modules = db.modules.filter(m => m.courseId !== id);
    db.lessons = db.lessons.filter(l => !moduleIds.includes(l.moduleId));
    saveDB(db);
    return send(res, 200, { success: true });
  }

  // Modules
  if (url.pathname === '/api/modules' && req.method === 'GET') {
    const courseId = url.searchParams.get('courseId');
    const items = courseId ? db.modules.filter(m => m.courseId === courseId) : db.modules;
    return send(res, 200, items);
  }
  if (url.pathname === '/api/modules' && req.method === 'POST') {
    const body = await parseBody(req);
    const course = db.courses.find(c => c.id === body.courseId);
    if (!course) return send(res, 400, { error: 'Course not found' });
    const module = { id: uid('module'), createdAt: new Date().toISOString(), ...body };
    db.modules.push(module);
    saveDB(db);
    return send(res, 201, module);
  }
  if (url.pathname.startsWith('/api/modules/') && req.method === 'PUT') {
    const id = url.pathname.split('/').pop();
    const body = await parseBody(req);
    const idx = db.modules.findIndex(m => m.id === id);
    if (idx === -1) return send(res, 404, { error: 'Module not found' });
    db.modules[idx] = { ...db.modules[idx], ...body };
    saveDB(db);
    return send(res, 200, db.modules[idx]);
  }
  if (url.pathname.startsWith('/api/modules/') && req.method === 'DELETE') {
    const id = url.pathname.split('/').pop();
    db.modules = db.modules.filter(m => m.id !== id);
    db.lessons = db.lessons.filter(l => l.moduleId !== id);
    saveDB(db);
    return send(res, 200, { success: true });
  }

  // Lessons
  if (url.pathname === '/api/lessons' && req.method === 'GET') {
    const moduleId = url.searchParams.get('moduleId');
    const items = moduleId ? db.lessons.filter(l => l.moduleId === moduleId) : db.lessons;
    return send(res, 200, items);
  }
  if (url.pathname === '/api/lessons' && req.method === 'POST') {
    const body = await parseBody(req);
    const module = db.modules.find(m => m.id === body.moduleId);
    if (!module) return send(res, 400, { error: 'Module not found' });
    const lesson = { id: uid('lesson'), createdAt: new Date().toISOString(), ...body };
    db.lessons.push(lesson);
    saveDB(db);
    return send(res, 201, lesson);
  }
  if (url.pathname.startsWith('/api/lessons/') && req.method === 'PUT') {
    const id = url.pathname.split('/').pop();
    const body = await parseBody(req);
    const idx = db.lessons.findIndex(l => l.id === id);
    if (idx === -1) return send(res, 404, { error: 'Lesson not found' });
    db.lessons[idx] = { ...db.lessons[idx], ...body };
    saveDB(db);
    return send(res, 200, db.lessons[idx]);
  }
  if (url.pathname.startsWith('/api/lessons/') && req.method === 'DELETE') {
    const id = url.pathname.split('/').pop();
    db.lessons = db.lessons.filter(l => l.id !== id);
    saveDB(db);
    return send(res, 200, { success: true });
  }

  // Not Found
  send(res, 404, { error: 'Not Found' });
});

server.listen(PORT, () => {
  console.log(`Mock API server running on http://localhost:${PORT}`);
});