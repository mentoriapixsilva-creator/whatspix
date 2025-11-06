import { Module } from '../types/courseTypes';
import { progressService } from './progressService';
import { supabase } from '../lib/supabase';

// Chaves para o localStorage
const PROGRESS_KEY = 'whatspix_student_progress';
// Removido: BOOKMARKS_KEY, agora persistimos em Supabase em lesson_bookmarks

export interface StudentProgress {
  courseId: string;
  lessonId: string;
  moduleId?: number; // opcional para progresso por módulo
  completed: boolean;
  watchTime: number; // em segundos
  completedAt?: string;
}

export interface Bookmark {
  id: string;
  courseId: string;
  lessonId: string;
  timestamp: string;
  position: number; // em segundos
}

// Estatísticas agregadas por curso
export type CourseStats = Record<string, {
  totalWatchTime: number;
  completedLessons: number;
  totalLessons: number;
  lastActivityAt?: string;
}>;

// Salvar progresso do estudante (versão melhorada com backend)
export const updateStudentProgress = async (courseId: string, lessonId: string, progress: Partial<StudentProgress>) => {
  try {
    // Tentar salvar no backend primeiro
    if (progressService && progress.moduleId) {
      await progressService.updateLessonProgress(
        lessonId,
        courseId,
        progress.moduleId.toString(),
        {
          completed: progress.completed,
          watchTimeSeconds: progress.watchTime,
          lastPositionSeconds: progress.watchTime,
          percentage: progress.completed ? 100 : Math.min(95, Math.floor((progress.watchTime || 0) / 60) * 5) // Estimativa baseada no tempo
        }
      );
    }

    // Manter compatibilidade com localStorage
    const progressData = await getStudentProgress();
    const existingIndex = progressData.findIndex(p => p.courseId === courseId && p.lessonId === lessonId);
    
    const updatedProgress: StudentProgress = {
      courseId,
      lessonId,
      moduleId: progress.moduleId,
      completed: false,
      watchTime: 0,
      ...progress
    };
    
    if (existingIndex !== -1) {
      progressData[existingIndex] = updatedProgress;
    } else {
      progressData.push(updatedProgress);
    }
    
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressData));
  } catch (error) {
    console.error('Erro ao salvar progresso:', error);
    
    // Fallback para localStorage apenas
    const progressData = await getStudentProgress();
    const existingIndex = progressData.findIndex(p => p.courseId === courseId && p.lessonId === lessonId);
    
    const updatedProgress: StudentProgress = {
      courseId,
      lessonId,
      moduleId: progress.moduleId,
      completed: false,
      watchTime: 0,
      ...progress
    };
    
    if (existingIndex !== -1) {
      progressData[existingIndex] = updatedProgress;
    } else {
      progressData.push(updatedProgress);
    }
    
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressData));
  }
};

// Obter progresso do estudante (versão melhorada com backend)
export const getStudentProgress = async (courseId?: string): Promise<StudentProgress[]> => {
  try {
    // Tentar buscar do backend primeiro quando houver courseId
    if (progressService && courseId) {
      const backendProgress = await progressService.getCourseProgress(courseId);
      if (backendProgress && backendProgress.length > 0) {
        return backendProgress.map(bp => ({
          courseId: bp.course_id,
          lessonId: bp.lesson_id,
          moduleId: bp.module_id ? parseInt(bp.module_id) : undefined,
          completed: bp.completed,
          watchTime: bp.watch_time_seconds,
          completedAt: bp.completed_at
        }));
      }
    }

    // Fallback para localStorage: retornar todo progresso ou filtrado por courseId
    const localDataRaw = localStorage.getItem(PROGRESS_KEY) || '[]';
    const localData: StudentProgress[] = JSON.parse(localDataRaw);
    return courseId ? localData.filter(p => p.courseId === courseId) : localData;
  } catch (error) {
    console.error('Erro ao carregar progresso:', error);
    const localDataRaw = localStorage.getItem(PROGRESS_KEY) || '[]';
    const localData: StudentProgress[] = JSON.parse(localDataRaw);
    return courseId ? localData.filter(p => p.courseId === courseId) : localData;
  }
};

// Versão síncrona (mantida para compatibilidade)
export const getStudentProgressSync = (): StudentProgress[] => {
  try {
    const localDataRaw = localStorage.getItem(PROGRESS_KEY) || '[]';
    return JSON.parse(localDataRaw);
  } catch (error) {
    console.error('Erro ao carregar progresso:', error);
    return [];
  }
};

// Obter progresso de uma aula específica
export const getLessonProgress = async (lessonId: string): Promise<StudentProgress | null> => {
  try {
    // Tentar buscar do backend primeiro
    if (progressService) {
      const backendProgress = await progressService.getLessonProgress(lessonId);
      if (backendProgress) {
        return {
          courseId: backendProgress.course_id,
          lessonId: backendProgress.lesson_id,
          moduleId: backendProgress.module_id ? parseInt(backendProgress.module_id) : undefined,
          completed: backendProgress.completed,
          watchTime: backendProgress.watch_time_seconds,
          completedAt: backendProgress.completed_at
        };
      }
    }

    // Fallback para localStorage
    const localProgress = getStudentProgressSync();
    return localProgress.find(p => p.lessonId === lessonId) || null;
  } catch (error) {
    console.error('Erro ao buscar progresso da aula:', error);
    
    // Fallback para localStorage
    const localProgress = getStudentProgressSync();
    return localProgress.find(p => p.lessonId === lessonId) || null;
  }
};

async function getUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (!user) throw new Error('Usuário não autenticado');
  return user.id;
}

function mapBookmarkRow(row: any): Bookmark {
  return {
    id: row.id,
    courseId: row.course_id,
    lessonId: String(row.lesson_id),
    timestamp: row.created_at,
    position: row.position_seconds ?? 0,
  };
}

// Adicionar bookmark (persistência em Supabase)
export const addBookmark = async (courseId: string, lessonId: string, position: number = 0): Promise<Bookmark | null> => {
  try {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('lesson_bookmarks')
      .insert([{ user_id: userId, course_id: courseId, lesson_id: lessonId, position_seconds: Math.floor(position) }])
      .select('*')
      .single();
    if (error) throw error;
    const bm = mapBookmarkRow(data);
    window.dispatchEvent(new CustomEvent('bookmarksUpdated'));
    return bm;
  } catch (error) {
    console.error('Erro ao adicionar bookmark:', error);
    return null;
  }
};

// Obter bookmarks (Supabase)
export const getBookmarks = async (): Promise<Bookmark[]> => {
  try {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('lesson_bookmarks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapBookmarkRow);
  } catch (error) {
    console.error('Erro ao carregar bookmarks:', error);
    return [];
  }
};

// Versão síncrona (compatibilidade): retornar [] e depender de efeitos assíncronos
export const getBookmarksSync = (): Bookmark[] => [];

// Remover bookmark (Supabase)
export const removeBookmark = async (bookmarkId: string): Promise<boolean> => {
  try {
    const userId = await getUserId();
    const { error } = await supabase
      .from('lesson_bookmarks')
      .delete()
      .eq('id', bookmarkId)
      .eq('user_id', userId);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('bookmarksUpdated'));
    return true;
  } catch (error) {
    console.error('Erro ao remover bookmark:', error);
    return false;
  }
};

// Calcular progresso do curso (versão melhorada com backend)
export const calculateCourseProgress = async (courseId: string): Promise<number> => {
  try {
    // Tentar usar dados do backend primeiro
    if (progressService) {
      const summary = await progressService.getCourseProgressSummary(courseId);
      if (summary) {
        return summary.progress_percentage;
      }
    }

    // Fallback para localStorage
    const progress = getStudentProgressSync();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    if (courseProgress.length === 0) return 0;
    
    const completedLessons = courseProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / courseProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso:', error);
    
    // Fallback para localStorage
    const progress = getStudentProgressSync();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    if (courseProgress.length === 0) return 0;
    
    const completedLessons = courseProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / courseProgress.length) * 100);
  }
};

// Versão síncrona (mantida para compatibilidade)
export const calculateCourseProgressSync = (courseId: string): number => {
  try {
    const progress = getStudentProgressSync();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    if (courseProgress.length === 0) return 0;
    
    const completedLessons = courseProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / courseProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso:', error);
    return 0;
  }
};

// Calcular progresso por módulo (versão melhorada com backend)
export const calculateModuleProgress = async (courseId: string, moduleId: number): Promise<number> => {
  try {
    // Tentar usar dados do backend primeiro
    if (progressService) {
      const summary = await progressService.getModuleProgressSummary(moduleId.toString(), courseId);
      if (summary) {
        return summary.progress_percentage;
      }
    }

    // Fallback para localStorage
    const progress = getStudentProgressSync();
    const moduleProgress = progress.filter(p => p.courseId === courseId && p.moduleId === moduleId);
    if (moduleProgress.length === 0) return 0;
    const completedLessons = moduleProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / moduleProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso do módulo:', error);
    
    // Fallback para localStorage
    const progress = getStudentProgressSync();
    const moduleProgress = progress.filter(p => p.courseId === courseId && p.moduleId === moduleId);
    if (moduleProgress.length === 0) return 0;
    const completedLessons = moduleProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / moduleProgress.length) * 100);
  }
};

// Versão síncrona do progresso do módulo (mantida para compatibilidade)
export const calculateModuleProgressSync = (courseId: string, moduleId: number): number => {
  try {
    const progress = getStudentProgressSync();
    const moduleProgress = progress.filter(p => p.courseId === courseId && p.moduleId === moduleId);
    if (moduleProgress.length === 0) return 0;
    const completedLessons = moduleProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / moduleProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso do módulo:', error);
    return 0;
  }
};

// Estatísticas agregadas por curso
export const getAllCourseStats = (): CourseStats => {
  try {
    const progress = getStudentProgressSync();
    const stats: CourseStats = {};
    for (const p of progress) {
      if (!stats[p.courseId]) {
        stats[p.courseId] = {
          totalWatchTime: 0,
          completedLessons: 0,
          totalLessons: 0,
          lastActivityAt: undefined
        };
      }
      const s = stats[p.courseId];
      s.totalLessons += 1;
      if (p.completed) s.completedLessons += 1;
      s.totalWatchTime += p.watchTime || 0;
      s.lastActivityAt = p.completedAt || s.lastActivityAt;
    }
    return stats;
  } catch (error) {
    console.error('Erro ao obter estatísticas dos cursos:', error);
    return {};
  }
};

// Versão síncrona (alias)
export const getAllCourseStatsSync = (): CourseStats => getAllCourseStats();

// Obter URL limpa do vídeo
// Detectar links do ScreenRec
export const isScreenrecUrl = (url: string): boolean => {
  if (!url) return false;
  return /screenrec\.com/i.test(url) || /streamingvideoprovider\.com/i.test(url);
};

// Obter URL de embed do ScreenRec
export const getScreenrecEmbedUrl = (url: string): string => {
  if (!url) return '';
  // padroes conhecidos: https://screenrec.com/share/<id>
  const rxShare = /screenrec\.com\/share\/([A-Za-z0-9_-]+)/i;
  const rxShow = /screenrec\.com\/show\/([A-Za-z0-9_-]+)/i;
  const shareMatch = url.match(rxShare);
  const showMatch = url.match(rxShow);
  if (shareMatch) {
    const id = shareMatch[1];
    // tentar caminho de embed dedicado; se nao existir, a propria pagina de share funciona em iframe
    return `https://screenrec.com/share/${id}`;
  }
  if (showMatch) {
    const id = showMatch[1];
    return `https://screenrec.com/show/${id}`;
  }
  // fallback: retornar original
  return url;
};

export const getCleanVideoUrl = (url: string): string => {
  if (!url) return '';

  // ScreenRec: usar página de embed
  if (isScreenrecUrl(url)) {
    return getScreenrecEmbedUrl(url);
  }

  // Se já for embed, retorna como está
  if (url.includes('/embed/')) return url;

  // Converter URL do YouTube para embed sem controles
  const youtubeRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
  const match = url.match(youtubeRegex);

  if (match) {
    const videoId = match[1];
    return `https://www.youtube.com/embed/${videoId}?rel=0&showinfo=0&modestbranding=1&autohide=1&controls=0&iv_load_policy=3&cc_load_policy=1`;
  }

  return url;
};

// Obter thumbnail do YouTube
export const getYouTubeThumbnail = (url: string): string => {
  if (!url) return '';
  
  const youtubeRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
  const match = url.match(youtubeRegex);
  
  if (match) {
    const videoId = match[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  }
  
  return '';
};

// Formatar duração
export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};