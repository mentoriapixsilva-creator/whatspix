import { Module } from '../types/courseTypes';

// Chaves para o localStorage
const PROGRESS_KEY = 'whatspix_student_progress';
const BOOKMARKS_KEY = 'whatspix_student_bookmarks';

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

// Salvar progresso do estudante
export const updateStudentProgress = (courseId: string, lessonId: string, progress: Partial<StudentProgress>) => {
  try {
    const progressData = getStudentProgress();
    const existingIndex = progressData.findIndex(p => p.courseId === courseId && p.lessonId === lessonId);
    
    const updatedProgress: StudentProgress = {
      courseId,
      lessonId,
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
  }
};

// Obter progresso do estudante
export const getStudentProgress = (): StudentProgress[] => {
  try {
    const data = localStorage.getItem(PROGRESS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Erro ao carregar progresso:', error);
    return [];
  }
};

// Adicionar bookmark
export const addBookmark = (courseId: string, lessonId: string, position: number = 0) => {
  try {
    const bookmarks = getBookmarks();
    const newBookmark: Bookmark = {
      id: Date.now().toString(),
      courseId,
      lessonId,
      timestamp: new Date().toISOString(),
      position
    };
    
    bookmarks.push(newBookmark);
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  } catch (error) {
    console.error('Erro ao adicionar bookmark:', error);
  }
};

// Obter bookmarks
export const getBookmarks = (): Bookmark[] => {
  try {
    const data = localStorage.getItem(BOOKMARKS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Erro ao carregar bookmarks:', error);
    return [];
  }
};

// Remover bookmark
export const removeBookmark = (bookmarkId: string) => {
  try {
    const bookmarks = getBookmarks();
    const filteredBookmarks = bookmarks.filter(b => b.id !== bookmarkId);
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(filteredBookmarks));
  } catch (error) {
    console.error('Erro ao remover bookmark:', error);
  }
};

// Calcular progresso do curso
export const calculateCourseProgress = (courseId: string): number => {
  try {
    const progress = getStudentProgress();
    const courseProgress = progress.filter(p => p.courseId === courseId);
    
    if (courseProgress.length === 0) return 0;
    
    const completedLessons = courseProgress.filter(p => p.completed).length;
    return Math.round((completedLessons / courseProgress.length) * 100);
  } catch (error) {
    console.error('Erro ao calcular progresso:', error);
    return 0;
  }
};

// Obter URL limpa do vídeo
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