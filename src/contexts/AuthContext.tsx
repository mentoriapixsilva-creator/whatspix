import { createContext, useContext, useState, ReactNode, useEffect, useRef } from 'react';
import { studentService } from '../services/studentService';
import { auditService } from '../services/auditService';
import { supabase } from '../lib/supabase';
import { simpleHash } from '../utils/simpleHash';

// Tipos para o sistema mock
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  avatar?: string;
}

interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  reputation_points: number;
  level: number;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  setProfile: (profile: Profile | null) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

// Login mock desativado: não há usuários/perfis mock

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);

  const SESSION_KEY = 'whatspix_auth_session';

  type Session = {
    token: string;
    userId: string;
    expiresAt: string; // ISO string
  };

  const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'mentoriapixsilva@gmail.com').toLowerCase();
  const USE_SUPABASE = (import.meta.env.VITE_USE_SUPABASE_AUTH === 'true' || import.meta.env.VITE_USE_SUPABASE_AUTH === '1');
  const ALLOW_ADMIN_FALLBACK = (import.meta.env.VITE_ALLOW_ADMIN_FALLBACK === 'true' || import.meta.env.VITE_ALLOW_ADMIN_FALLBACK === '1');
  const MAX_ATTEMPTS = Number(import.meta.env.VITE_MAX_LOGIN_ATTEMPTS || 5);
  const LOCK_MINUTES = Number(import.meta.env.VITE_LOCK_MINUTES || 15);
  const SESSION_TIMEOUT_MINUTES = Number(import.meta.env.VITE_SESSION_TIMEOUT_MINUTES || 30);

  const lastActivityRef = useRef<number>(Date.now());

  const ATTEMPTS_KEY = 'whatspix_login_attempts';
  type AttemptInfo = { count: number; last: number; lockUntil?: number };

  const readAttempts = (): Record<string, AttemptInfo> => {
    try { const raw = localStorage.getItem(ATTEMPTS_KEY); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
  };
  const writeAttempts = (data: Record<string, AttemptInfo>) => {
    try { localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(data)); } catch {}
  };

  const readSession = (): Session | null => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const writeSession = (session: Session | null) => {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  };

  // Removido seeding de usuário de demonstração

  // Restaurar sessão ao carregar e definir timeout de sessão
  useEffect(() => {
    (async () => {
      if (USE_SUPABASE) {
        const { data: { session } } = await supabase.auth.getSession();
        const s = session?.user;
        if (s) {
          const email = (s.email || '').toLowerCase();
          const name = s.user_metadata?.display_name || s.user_metadata?.name || email.split('@')[0];
          // Consultar papel via tabela user_roles
          let isAdmin = false;
          try {
            const { data: roles } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', s.id);
            isAdmin = !!roles?.some(r => r.role === 'admin');
          } catch {}
          // Fallback: ADMIN_EMAIL continua sendo admin
          if (email === ADMIN_EMAIL) isAdmin = true;

          setUser({ id: s.id, email, name, role: isAdmin ? 'admin' : 'user' });
          setProfile({
            id: s.id,
            username: email.split('@')[0],
            display_name: name,
            bio: '',
            reputation_points: 0,
            level: isAdmin ? 10 : 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
          return;
        }
      }

      const session = readSession();
      if (!session) return;
      if (new Date(session.expiresAt).getTime() < Date.now()) {
        writeSession(null);
        return;
      }
      // Restaurar aluno via Supabase (simple_students)
      try {
        const { data: sData, error: sErr } = await supabase
          .from('simple_students')
          .select('id, email, name, status')
          .eq('id', session.userId)
          .single();
        if (sErr) throw sErr;
        if (sData && (sData.status || 'active') === 'active') {
          const email = (sData.email || '').toLowerCase();
          setUser({ id: sData.id, email, name: sData.name, role: email === ADMIN_EMAIL ? 'admin' : 'user' });
          setProfile({
            id: sData.id,
            username: email.split('@')[0],
            display_name: sData.name,
            bio: '',
            reputation_points: 0,
            level: email === ADMIN_EMAIL ? 10 : 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        } else {
          writeSession(null);
        }
      } catch {
        writeSession(null);
      }
    })();
  }, [USE_SUPABASE, ADMIN_EMAIL]);

  // Timeout de sessão por inatividade
  useEffect(() => {
    const timeoutMs = SESSION_TIMEOUT_MINUTES * 60 * 1000;
    let interval: number | undefined;

    const bump = () => { lastActivityRef.current = Date.now(); };

    if (user) {
      // Eventos comuns de atividade
      document.addEventListener('mousemove', bump);
      document.addEventListener('keydown', bump);
      document.addEventListener('click', bump);
      document.addEventListener('scroll', bump);

      interval = window.setInterval(() => {
        if (!user) return;
        const idle = Date.now() - lastActivityRef.current;
        if (idle > timeoutMs) {
          auditService.log('session_timeout', { userId: user.id, idleMs: idle });
          signOut();
        }
      }, 30_000);
    }

    return () => {
      if (interval) window.clearInterval(interval);
      document.removeEventListener('mousemove', bump);
      document.removeEventListener('keydown', bump);
      document.removeEventListener('click', bump);
      document.removeEventListener('scroll', bump);
    };
  }, [user, SESSION_TIMEOUT_MINUTES]);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const lower = email.toLowerCase();
      const isAdminEmail = lower === ADMIN_EMAIL;
      // Proteção contra força bruta (client-side)
      const attempts = readAttempts();
      const info = attempts[lower];
      const now = Date.now();
      // Nunca bloquear o admin por tentativas inválidas
      if (!isAdminEmail && info?.lockUntil && info.lockUntil > now) {
        auditService.log('login_locked', { email: lower });
        throw new Error('Muitas tentativas inválidas. Tente novamente mais tarde.');
      }
      // Fluxo principal: Supabase Auth para todos quando habilitado
      if (USE_SUPABASE) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          const msg = (error as any)?.message || '';
          const code = (error as any)?.code || '';
          const providerDisabled = code === 'email_provider_disabled' || /email logins are disabled/i.test(msg);

          // Se o provedor de email estiver desativado e o fallback estiver habilitado, cair para simple_students
          if (providerDisabled && ALLOW_ADMIN_FALLBACK) {
            // continua para bloco de fallback abaixo
          } else {
            const prev = attempts[lower] || { count: 0, last: 0 };
            const newCount = prev.count + 1;
            const lockUntil = newCount >= MAX_ATTEMPTS ? now + LOCK_MINUTES * 60 * 1000 : undefined;
            // Não bloquear admin; bloquear usuários comuns
            attempts[lower] = isAdminEmail ? { count: newCount, last: now } : { count: newCount, last: now, lockUntil };
            writeAttempts(attempts);
            auditService.log('login_failed', { email: lower, count: newCount });
            // Mensagem clara quando provedor está desativado
            if (providerDisabled) {
              throw new Error('O login por email está desativado no Supabase. Ative o provedor "Email" em Authentication > Providers.');
            }
            throw new Error((error as any)?.message || 'Credenciais inválidas');
          }
        } else {
          const u = data.user!;
          const displayName = u.user_metadata?.display_name || u.user_metadata?.name || lower.split('@')[0];
          // Consultar papel via tabela user_roles
          let isAdmin = false;
          try {
            const { data: roles } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', u.id);
            isAdmin = !!roles?.some(r => r.role === 'admin');
          } catch {}
          if (isAdminEmail) isAdmin = true;

          setUser({ id: u.id, email: lower, name: displayName, role: isAdmin ? 'admin' : 'user' });
          setProfile({
            id: u.id,
            username: lower.split('@')[0],
            display_name: displayName,
            bio: '',
            reputation_points: 0,
            level: isAdmin ? 10 : 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
          if (attempts[lower]) { delete attempts[lower]; writeAttempts(attempts); }
          auditService.log('login', { userId: u.id });
          return;
        }
      }

      // Fallback: login via tabela simple_students (modo legado)
      const { data: studentRows, error: studentErr } = await supabase
        .from('simple_students')
        .select('id, email, name, status, password_hash')
        .eq('email', lower)
        .limit(1);
      if (studentErr) {
        throw new Error(studentErr.message || 'Falha ao consultar alunos');
      }
      const dbStudent = studentRows && studentRows[0];
      if (!dbStudent || dbStudent.password_hash !== simpleHash(password)) {
        const prev = attempts[lower] || { count: 0, last: 0 };
        const newCount = prev.count + 1;
        const lockUntil = newCount >= MAX_ATTEMPTS ? now + LOCK_MINUTES * 60 * 1000 : undefined;
        attempts[lower] = { count: newCount, last: now, lockUntil };
        writeAttempts(attempts);
        auditService.log('login_failed', { email: lower, count: newCount });
        throw new Error('Credenciais inválidas');
      }
      if ((dbStudent.status || 'active') !== 'active') {
        throw new Error('Seu acesso não está ativo');
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const token = `${Date.now().toString()}_${Math.random().toString(36).slice(2, 10)}`;
      writeSession({ token, userId: dbStudent.id, expiresAt });
      if (attempts[lower]) { delete attempts[lower]; writeAttempts(attempts); }

      const isAdmin = lower === ADMIN_EMAIL;
      setUser({ id: dbStudent.id, email: lower, name: dbStudent.name, role: isAdmin ? 'admin' : 'user' });
      setProfile({
        id: dbStudent.id,
        username: lower.split('@')[0],
        display_name: dbStudent.name,
        bio: '',
        reputation_points: 0,
        level: isAdmin ? 10 : 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      auditService.log('login', { userId: dbStudent.id });
    } finally {
      setLoading(false);
    }
  };

  const signOut = () => {
    if (user) {
      auditService.log('logout', { userId: user.id });
    }
    writeSession(null);
    setUser(null);
    setProfile(null);
    if (USE_SUPABASE) {
      try { supabase.auth.signOut(); } catch {}
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, setProfile, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};