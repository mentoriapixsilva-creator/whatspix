// Mock Supabase client for local development
// Chama uma API local; sem fallback para localStorage
import { logger } from './logger';

// Tipos mínimos usados pelo cliente mock
export type LCourse = {
  id: string;
  title: string;
  description?: string;
  published?: boolean;
  createdAt?: string;
};
export type LModule = {
  id: string;
  courseId: string;
  title: string;
  order?: number;
  createdAt?: string;
};
export type LLesson = {
  id: string;
  moduleId: string;
  title: string;
  order?: number;
  content?: string;
  duration?: number;
  createdAt?: string;
};

export type CreateCourseInput = Omit<LCourse, 'id' | 'createdAt'>;
export type CreateModuleInput = Omit<LModule, 'id' | 'createdAt'>;
export type CreateLessonInput = Omit<LLesson, 'id' | 'createdAt'>;

const API_URL = 'http://localhost:4000/api';

async function tryFetch(path: string, opts?: RequestInit) {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    return null; // API indisponível
  }
}

export const mockSupabaseClient = {
  // courses
  async getCourses(): Promise<LCourse[]> {
    const data = await tryFetch('/courses');
    const result = (data as LCourse[]) ?? [];
    logger.log(data ? 'info' : 'warn', 'api:courses:list', 'List courses', { count: result.length, from: data ? 'api' : 'none' });
    return result;
  },
  async createCourse(input: CreateCourseInput): Promise<LCourse> {
    const data = await tryFetch('/courses', { method: 'POST', body: JSON.stringify(input) });
    logger.log(data ? 'info' : 'warn', 'api:courses:create', 'Create course', { input, from: data ? 'api' : 'none' });
    return data as LCourse;
  },
  async updateCourse(id: string, patch: Partial<LCourse>): Promise<LCourse | null> {
    const data = await tryFetch(`/courses/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    logger.log(data ? 'info' : 'warn', 'api:courses:update', 'Update course', { id, patch, from: data ? 'api' : 'none' });
    return (data as LCourse) ?? null;
  },
  async deleteCourse(id: string): Promise<{ success: boolean }> {
    const data = await tryFetch(`/courses/${id}`, { method: 'DELETE' });
    const ok = data ? !!(data as any)?.success : false;
    logger.log(ok ? 'info' : 'warn', 'api:courses:delete', 'Delete course', { id, from: data ? 'api' : 'none' });
    return { success: ok };
  },

  // modules
  async getModules(courseId?: string): Promise<LModule[]> {
    const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
    const data = await tryFetch(`/modules${query}`);
    const result = (data as LModule[]) ?? [];
    logger.log(data ? 'info' : 'warn', 'api:modules:list', 'List modules', { count: result.length, courseId, from: data ? 'api' : 'none' });
    return result;
  },
  async createModule(input: CreateModuleInput): Promise<LModule> {
    const data = await tryFetch('/modules', { method: 'POST', body: JSON.stringify(input) });
    logger.log(data ? 'info' : 'warn', 'api:modules:create', 'Create module', { input, from: data ? 'api' : 'none' });
    return data as LModule;
  },
  async updateModule(id: string, patch: Partial<LModule>): Promise<LModule | null> {
    const data = await tryFetch(`/modules/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    logger.log(data ? 'info' : 'warn', 'api:modules:update', 'Update module', { id, patch, from: data ? 'api' : 'none' });
    return (data as LModule) ?? null;
  },
  async deleteModule(id: string): Promise<{ success: boolean }> {
    const data = await tryFetch(`/modules/${id}`, { method: 'DELETE' });
    const ok = data ? !!(data as any)?.success : false;
    logger.log(ok ? 'info' : 'warn', 'api:modules:delete', 'Delete module', { id, from: data ? 'api' : 'none' });
    return { success: ok };
  },

  // lessons
  async getLessons(moduleId?: string): Promise<LLesson[]> {
    const query = moduleId ? `?moduleId=${encodeURIComponent(moduleId)}` : '';
    const data = await tryFetch(`/lessons${query}`);
    const result = (data as LLesson[]) ?? [];
    logger.log(data ? 'info' : 'warn', 'api:lessons:list', 'List lessons', { count: result.length, moduleId, from: data ? 'api' : 'none' });
    return result;
  },
  async createLesson(input: CreateLessonInput): Promise<LLesson> {
    const data = await tryFetch('/lessons', { method: 'POST', body: JSON.stringify(input) });
    logger.log(data ? 'info' : 'warn', 'api:lessons:create', 'Create lesson', { input, from: data ? 'api' : 'none' });
    return data as LLesson;
  },
  async updateLesson(id: string, patch: Partial<LLesson>): Promise<LLesson | null> {
    const data = await tryFetch(`/lessons/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    logger.log(data ? 'info' : 'warn', 'api:lessons:update', 'Update lesson', { id, patch, from: data ? 'api' : 'none' });
    return (data as LLesson) ?? null;
  },
  async deleteLesson(id: string): Promise<{ success: boolean }> {
    const data = await tryFetch(`/lessons/${id}`, { method: 'DELETE' });
    const ok = data ? !!(data as any)?.success : false;
    logger.log(ok ? 'info' : 'warn', 'api:lessons:delete', 'Delete lesson', { id, from: data ? 'api' : 'none' });
    return { success: ok };
  },
};