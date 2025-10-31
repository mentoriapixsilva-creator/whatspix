import { Module, Lesson } from '../types/courseTypes';
import { loadAdminCoursesSync, saveAdminCourses, SharedCourse } from './dataService';
import { progressService, bookmarksService, migrationService } from './supabaseService';
import { useAuth } from '../contexts/AuthContext';

export interface StudentProgress {
  courseId: string;
  lessonId: string;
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

export interface CourseStats {
  totalStudents: number;
  averageProgress: number;
  completionRate: number;
  totalWatchTime: number;
}

const PROGRESS_KEY = 'whatspix_student_progress';
const BOOKMARKS_KEY = 'whatspix_student_bookmarks';
const COURSE_STATS_KEY = 'whatspix_course_stats';

// Função para obter o ID do usuário atual
const getCurrentUserId = (): string | null => {
  // Tentar obter do contexto de autenticação do Supabase
  // Isso deve ser feito através de um hook ou passando o usuário autenticado
  // Por enquanto, vamos retornar um ID fixo ou null se não houver usuário logado
  // Em um ambiente real, você usaria algo como `supabase.auth.user()?.id`
  // ou um contexto de autenticação que forneça o ID do usuário.
  console.warn("getCurrentUserId está usando um ID temporário ou fixo. Implementar autenticação real do Supabase.");
  return "mock-user-id"; // Substituir por ID real do Supabase
};

// Gerenciar progresso do aluno (agora usa Supabase)
export const getStudentProgress = async (): Promise<StudentProgress[]> => {
  const userId = getCurrentUserId();
  if (!userId) return [];

  try {
    const supabaseProgress = await progressService.getUserProgress(userId);
    
    if (supabaseProgress.length > 0) {
      return supabaseProgress.map(p => ({
        courseId: p.course_id,
        lessonId: p.lesson_id,
        completed: p.completed,
        watchTime: p.watch_time,
        completedAt: p.completed_at || undefined
      }));
    }
    
    // Se não houver progresso no Supabase, verificar localStorage e migrar
    const data = localStorage.getItem(PROGRESS_KEY);
    if (data) {
      const localProgress = JSON.parse(data);
      await migrationService.migrateStudentProgress(userId);
      localStorage.removeItem(PROGRESS_KEY); // Remover após migração
      return localProgress;
    }
    
    return [];
  } catch (error) {
    console.error('Erro ao carregar progresso do Supabase ou migrar, retornando vazio:', error);
    return [];
  }
};

// Versão síncrona para getStudentProgress
export const getStudentProgressSync = (): StudentProgress[] => {
  const data = localStorage.getItem(PROGRESS_KEY);
  return data ? JSON.parse(data) : [];
};

// Versão síncrona para getBookmarks
export const getBookmarksSync = (): Bookmark[] => {
  const data = localStorage.getItem(BOOKMARKS_KEY);
  return data ? JSON.parse(data) : [];
};

// Versão síncrona para getAllCourseStats
export const getAllCourseStatsSync = (): Record<string, CourseStats> => {
  const data = localStorage.getItem(COURSE_STATS_KEY);
  return data ? JSON.parse(data) : {};
};

// Versão síncrona para calculateCourseProgress
export const calculateCourseProgressSync = (courseId: string): number => {
  const progress = getStudentProgressSync();
  const courseProgress = progress.filter(p => p.courseId === courseId);
  
  if (courseProgress.length === 0) return 0;
  
  const completedLessons = courseProgress.filter(p => p.completed).length;
  return Math.round((completedLessons / courseProgress.length) * 100);
};

export const updateStudentProgress = async (courseId: string, lessonId: string, progress: Partial<StudentProgress>) => {
  if (!courseId || !lessonId) return;
  
  const userId = getCurrentUserId();
  if (!userId) return;

  try {
    await progressService.updateLessonProgress(userId, courseId, lessonId, {
      completed: progress.completed,
      watch_time: progress.watchTime
    });
    
    // Não é mais necessário manter no localStorage
    // updateCourseStats(courseId); // Manter a atualização de estatísticas, se ainda for relevante
    
  } catch (error) {
    console.error('Erro ao atualizar progresso no Supabase:', error);
    // Em caso de erro, não há fallback para localStorage, pois ele será removido
  }
};

// Gerenciar bookmarks (agora usa Supabase)
export const getBookmarks = async (): Promise<Bookmark[]> => {
  const userId = getCurrentUserId();
  if (!userId) return [];

  try {
    const supabaseBookmarks = await bookmarksService.getUserBookmarks(userId);
    
    if (supabaseBookmarks.length > 0) {
      return supabaseBookmarks.map(b => ({
        id: b.id,
        courseId: b.course_id,
        lessonId: b.lesson_id,
        timestamp: b.created_at,
        position: b.position
      }));
    }
    
    // Se não houver bookmarks no Supabase, verificar localStorage e migrar
    const data = localStorage.getItem(BOOKMARKS_KEY);
    if (data) {
      const localBookmarks = JSON.parse(data);
      await migrationService.migrateBookmarks(userId);
      localStorage.removeItem(BOOKMARKS_KEY); // Remover após migração
      return localBookmarks;
    }
    
    return [];
  } catch (error) {
    console.error('Erro ao carregar bookmarks do Supabase ou migrar, retornando vazio:', error);
    return [];
  }
};

// Versão síncrona removida, pois o Supabase é assíncrono
// export const getBookmarksSync = (): Bookmark[] => {
//   const data = localStorage.getItem(BOOKMARKS_KEY);
//   return data ? JSON.parse(data) : [];
// };

export const addBookmark = async (courseId: string, lessonId: string, position: number = 0) => {
  if (!courseId || !lessonId) return;
  
  const userId = getCurrentUserId();
  if (!userId) return;

  try {
    await bookmarksService.addBookmark(userId, courseId, lessonId, position);
    // Não é mais necessário manter no localStorage
  } catch (error) {
    console.error('Erro ao adicionar bookmark no Supabase:', error);
  }
};

export const removeBookmark = async (bookmarkId: string) => {
  try {
    await bookmarksService.removeBookmark(bookmarkId);
    // Não é mais necessário remover do localStorage
  } catch (error) {
    console.error('Erro ao remover bookmark do Supabase:', error);
  }
};

// Gerenciar estatísticas dos cursos
export const getCourseStats = (courseId: string): CourseStats => {
  // Esta função precisará ser refeita para buscar do Supabase
  // Por enquanto, retorna um objeto vazio
  return {
    totalStudents: 0,
    averageProgress: 0,
    completionRate: 0,
    totalWatchTime: 0
  };
};

export const getAllCourseStats = (): Record<string, CourseStats> => {
  // Esta função precisará ser refeita para buscar do Supabase
  // Por enquanto, retorna um objeto vazio
  return {};
};

// Versão síncrona removida, pois o Supabase é assíncrono
// export const getAllCourseStatsSync = (): Record<string, CourseStats> => {
//   const data = localStorage.getItem(COURSE_STATS_KEY);
//   return data ? JSON.parse(data) : {};
// };

const updateCourseStats = async (courseId: string) => {
  try {
    const progress = await getStudentProgress();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    const totalStudents = new Set(courseProgress.map(p => `${p.courseId}-${p.lessonId}`)).size;
    const completedLessons = courseProgress.filter(p => p.completed).length;
    const totalLessons = courseProgress.length;
    const averageProgress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;
    const completionRate = totalStudents > 0 ? (completedLessons / totalStudents) * 100 : 0;
    const totalWatchTime = courseProgress.reduce((total, p) => total + p.watchTime, 0);

    // Esta parte precisará ser atualizada para salvar no Supabase
    // Por enquanto, apenas loga
    console.log(`Estatísticas do curso ${courseId} atualizadas:`, {
      totalStudents,
      averageProgress,
      completionRate,
      totalWatchTime
    });
    
  } catch (error) {
    console.error('Erro ao atualizar estatísticas do curso:', error);
  }
};

// Obter URL do vídeo sem controles do YouTube
export const getCleanVideoUrl = (url: string): string => {
  if (!url) return '';
  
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

// Formatar tempo de vídeo
export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// Calcular progresso do curso
export const calculateCourseProgress = async (courseId: string): Promise<number> => {
  try {
    const progress = await getStudentProgress();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    if (courseProgress.length === 0) return 0;
    
    const completedLessons = courseProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / courseProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso do curso:', error);
    return 0;
  }
};