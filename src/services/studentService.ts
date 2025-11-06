import { supabase } from '../lib/supabase';
import { simpleStudentsService } from './supabaseService';
import { simpleHash } from '../utils/simpleHash';

export type StudentStatus = 'active' | 'inactive' | 'suspended';

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: StudentStatus;
  courses: number;
  progress: number;
  joinedAt: string;
  passwordHash: string;
  funnelId?: string;
}

const STUDENTS_KEY = 'whatspix_admin_students';

function read(): Student[] {
  try {
    const raw = localStorage.getItem(STUDENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function write(students: Student[]) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
}

function uid() {
  return `${Date.now().toString()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Removido: hash local. Usando util compartilhado simpleHash para compatibilidade com Supabase

export const studentService = {
  loadStudents(): Student[] {
    return read();
  },


  saveStudents(students: Student[]): void {
    // Compat: manter localStorage para testes
    write(students);
    window.dispatchEvent(new CustomEvent('studentsUpdated'));

    // Migração: sincronizar melhor-esforço com Supabase em segundo plano
    (async () => {
      try {
        for (const s of students) {
          if (!s.email) continue;
          try {
            const existing = await simpleStudentsService.getByEmail(s.email);
            if (existing?.id) {
              await simpleStudentsService.update(existing.id, {
                name: s.name,
                phone: s.phone,
                status: s.status,
              });
            } else {
              // Sem senha em claro: gerar senha temporária
              await simpleStudentsService.create({
                email: s.email,
                password: 'temp-1234',
                name: s.name,
                phone: s.phone,
              });
            }
          } catch (err) {
            console.warn('Falha ao sincronizar aluno no Supabase:', s.email, err);
          }
        }
      } catch (e) {
        console.warn('Falha geral ao sincronizar alunos no Supabase:', e);
      }
    })();
  },

  addStudent(input: {
    name: string;
    email: string;
    phone: string;
    status: StudentStatus;
    password: string;
    funnelId?: string;
  }): Student {
    const students = read();
    const newStudent: Student = {
      id: uid(),
      name: input.name,
      email: input.email,
      phone: input.phone,
      status: input.status,
      courses: 0,
      progress: 0,
      joinedAt: new Date().toISOString().split('T')[0],
      passwordHash: simpleHash(input.password),
      funnelId: input.funnelId,
    };
    students.push(newStudent);
    // Persistir local (compatibilidade)
    write(students);
    window.dispatchEvent(new CustomEvent('studentsUpdated'));

    // Criar no Supabase (não bloqueante)
    (async () => {
      try {
        await simpleStudentsService.create({
          email: input.email,
          password: input.password,
          name: input.name,
          phone: input.phone,
        });
      } catch (err) {
        console.warn('Falha ao criar aluno no Supabase:', err);
      }
    })();
    return newStudent;
  },

  updateStudent(id: string, updates: Partial<Omit<Student, 'id' | 'passwordHash'>> & { password?: string }): Student | null {
    const students = read();
    const idx = students.findIndex(s => s.id === id);
    if (idx === -1) return null;
    const prev = students[idx];
    const next: Student = {
      ...prev,
      ...updates,
      passwordHash: updates.password ? simpleHash(updates.password) : prev.passwordHash,
    };
    students[idx] = next;
    // Atualizar local (compatibilidade)
    write(students);
    window.dispatchEvent(new CustomEvent('studentsUpdated'));

    // Atualizar no Supabase em segundo plano
    (async () => {
      try {
        // Descobrir pelo email
        const existing = next.email ? await simpleStudentsService.getByEmail(next.email) : null;
        const supabaseId = existing?.id || id; // fallback ao id local, se coincidir com Supabase
        const payload: any = {
          name: updates.name ?? next.name,
          phone: updates.phone ?? next.phone,
          status: updates.status ?? next.status,
        };
        if (updates.password) {
          payload.password_hash = simpleHash(updates.password);
        }
        if (supabaseId) {
          await supabase.from('simple_students').update(payload).eq('id', supabaseId);
        }
      } catch (err) {
        console.warn('Falha ao atualizar aluno no Supabase:', err);
      }
    })();
    return next;
  },

  deleteStudent(id: string): boolean {
    const students = read();
    const filtered = students.filter(s => s.id !== id);
    write(filtered);
    window.dispatchEvent(new CustomEvent('studentsUpdated'));

    // Remover no Supabase (melhor esforço)
    (async () => {
      try {
        // Tentamos mapear por email primeiro para obter id real
        const removed = students.find(s => s.id === id);
        const existing = removed?.email ? await simpleStudentsService.getByEmail(removed.email) : null;
        const targetId = existing?.id;
        if (targetId) {
          await supabase.from('simple_students').delete().eq('id', targetId);
        }
      } catch (err) {
        console.warn('Falha ao remover aluno no Supabase:', err);
      }
    })();
    return true;
  },

  verifyCredentials(email: string, password: string): Student | null {
    // Primeiro verificar no Supabase (preferível), com fallback ao localStorage
    // Sincronia limitada: como esta função é síncrona, consultamos local; para Supabase, fornecer alternativa assíncrona abaixo
    const students = read();
    const student = students.find(s => s.email.toLowerCase() === email.toLowerCase());
    if (!student) return null;
    const ok = student.passwordHash === simpleHash(password);
    if (!ok) return null;
    return student;
  },

  async verifyCredentialsAsync(email: string, password: string) {
    try {
      const row = await simpleStudentsService.getByEmail(email);
      if (!row) return null;
      const ok = row.password_hash === simpleHash(password);
      if (!ok) return null;
      // Mapear linha Supabase para Student mínimo
      const mapped: Student = {
        id: row.id,
        name: row.name || (row.email ? row.email.split('@')[0] : 'Usuário'),
        email: row.email,
        phone: row.phone || '',
        status: (row.status || 'active') as StudentStatus,
        courses: 0,
        progress: 0,
        joinedAt: (row.created_at || new Date().toISOString()).split('T')[0],
        passwordHash: row.password_hash || '',
      };
      return mapped;
    } catch (err) {
      console.warn('Falha ao verificar credenciais no Supabase:', err);
      return null;
    }
  }
};