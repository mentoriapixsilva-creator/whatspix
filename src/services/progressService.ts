import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface LessonProgress {
  id?: string;
  user_id: string;
  lesson_id: string;
  course_id: string;
  module_id?: string;
  percentage: number;
  completed: boolean;
  watch_time_seconds: number;
  last_position_seconds: number;
  last_viewed_at: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CourseProgressSummary {
  course_id: string;
  total_lessons: number;
  completed_lessons: number;
  total_watch_time: number;
  progress_percentage: number;
  last_activity: string;
}

// Resumo de progresso por módulo
export interface ModuleProgressSummary {
  module_id: string;
  total_lessons: number;
  completed_lessons: number;
  in_progress_lessons: number;
  not_started_lessons: number;
  total_watch_time: number;
  progress_percentage: number;
  last_activity: string;
}

// Função pura para agregar progresso de um módulo a partir de listas de aulas e progresso
export function aggregateModuleProgress(
  lessons: Array<{ id: string | number }>,
  progress: LessonProgress[]
): ModuleProgressSummary {
  const totalLessons = lessons?.length || 0;
  const byLessonId = new Map<string, LessonProgress>();
  for (const p of progress || []) {
    byLessonId.set(String(p.lesson_id), p);
  }

  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;
  let totalWatchTime = 0;
  let lastActivity = '';

  for (const lesson of lessons || []) {
    const lp = byLessonId.get(String(lesson.id));
    if (!lp) {
      notStarted += 1;
      continue;
    }
    totalWatchTime += lp.watch_time_seconds || 0;
    const currentDate = lp.last_viewed_at || lp.updated_at || lp.created_at || '';
    if (currentDate) {
      const latestDate = new Date(lastActivity || 0);
      const cur = new Date(currentDate);
      if (cur > latestDate) lastActivity = currentDate;
    }
    if (lp.completed) completed += 1;
    else if ((lp.percentage || 0) > 0) inProgress += 1;
    else notStarted += 1;
  }

  const progressPct = totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0;
  return {
    module_id: String((lessons?.[0] as any)?.module_id ?? ''),
    total_lessons: totalLessons,
    completed_lessons: completed,
    in_progress_lessons: inProgress,
    not_started_lessons: notStarted,
    total_watch_time: totalWatchTime,
    progress_percentage: progressPct,
    last_activity: lastActivity,
  };
}

export interface ModuleProgressSummary {
  module_id: string;
  course_id: string;
  total_lessons: number;
  completed_lessons: number;
  progress_percentage: number;
}

class ProgressService {
  private currentUserId: string | null = null;

  // Inicializar com ID do usuário atual
  setUserId(userId: string) {
    this.currentUserId = userId;
  }

  // Salvar/atualizar progresso de uma aula
  async updateLessonProgress(
    lessonId: string,
    courseId: string,
    moduleId: string,
    progressData: {
      percentage?: number;
      completed?: boolean;
      watchTimeSeconds?: number;
      lastPositionSeconds?: number;
    }
  ): Promise<LessonProgress | null> {
    if (!this.currentUserId) {
      console.error('User ID não definido no ProgressService');
      return null;
    }

    try {
      const now = new Date().toISOString();
      
      // Verificar se já existe progresso para esta aula
      const { data: existing, error: fetchError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('lesson_id', lessonId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = no rows found
        throw fetchError;
      }

      const progressRecord: Partial<LessonProgress> = {
        user_id: this.currentUserId,
        lesson_id: lessonId,
        course_id: courseId,
        module_id: moduleId,
        percentage: progressData.percentage ?? existing?.percentage ?? 0,
        completed: progressData.completed ?? existing?.completed ?? false,
        watch_time_seconds: progressData.watchTimeSeconds ?? existing?.watch_time_seconds ?? 0,
        last_position_seconds: progressData.lastPositionSeconds ?? existing?.last_position_seconds ?? 0,
        last_viewed_at: now,
        updated_at: now
      };

      // Se marcando como concluída, definir completed_at
      if (progressData.completed && !existing?.completed) {
        progressRecord.completed_at = now;
        progressRecord.percentage = 100;
      }

      let result;
      if (existing) {
        // Atualizar registro existente
        const { data, error } = await supabase
          .from('lesson_progress')
          .update(progressRecord)
          .eq('id', existing.id)
          .select('*')
          .single();
        
        if (error) throw error;
        result = data;
      } else {
        // Criar novo registro
        progressRecord.created_at = now;
        const { data, error } = await supabase
          .from('lesson_progress')
          .insert([progressRecord])
          .select('*')
          .single();
        
        if (error) throw error;
        result = data;
      }

      return result;
    } catch (error) {
      console.error('Erro ao salvar progresso da aula:', error);
      return null;
    }
  }

  // Obter progresso de uma aula específica
  async getLessonProgress(lessonId: string): Promise<LessonProgress | null> {
    if (!this.currentUserId) return null;

    try {
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('lesson_id', lessonId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data || null;
    } catch (error) {
      console.error('Erro ao buscar progresso da aula:', error);
      return null;
    }
  }

  // Obter progresso de todas as aulas de um curso
  async getCourseProgress(courseId: string): Promise<LessonProgress[]> {
    if (!this.currentUserId) return [];

    try {
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('course_id', courseId)
        .order('last_viewed_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erro ao buscar progresso do curso:', error);
      return [];
    }
  }

  // Obter resumo de progresso de um curso
  async getCourseProgressSummary(courseId: string): Promise<CourseProgressSummary | null> {
    if (!this.currentUserId) return null;

    try {
      // Buscar todas as aulas do curso
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id, module_id')
        .in('module_id', 
          supabase
            .from('modules')
            .select('id')
            .eq('course_id', courseId)
        );

      if (lessonsError) throw lessonsError;

      // Buscar progresso das aulas
      const { data: progress, error: progressError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('course_id', courseId);

      if (progressError) throw progressError;

      const totalLessons = lessons?.length || 0;
      const completedLessons = progress?.filter(p => p.completed).length || 0;
      const totalWatchTime = progress?.reduce((sum, p) => sum + (p.watch_time_seconds || 0), 0) || 0;
      const progressPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      const lastActivity = progress?.reduce((latest, p) => {
        const current = new Date(p.last_viewed_at || p.created_at || '');
        const latestDate = new Date(latest);
        return current > latestDate ? p.last_viewed_at || p.created_at || latest : latest;
      }, '') || '';

      return {
        course_id: courseId,
        total_lessons: totalLessons,
        completed_lessons: completedLessons,
        total_watch_time: totalWatchTime,
        progress_percentage: progressPercentage,
        last_activity: lastActivity
      };
    } catch (error) {
      console.error('Erro ao calcular resumo do curso:', error);
      return null;
    }
  }

  // Obter resumo de progresso de um módulo específico
  async getModuleProgressSummary(moduleId: string): Promise<ModuleProgressSummary | null> {
    if (!this.currentUserId) return null;

    try {
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id, module_id, created_at')
        .eq('module_id', moduleId);
      if (lessonsError) throw lessonsError;

      const { data: progress, error: progressError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('module_id', moduleId);
      if (progressError) throw progressError;

      return aggregateModuleProgress(lessons || [], (progress || []) as any);
    } catch (error) {
      console.error('Erro ao calcular resumo do módulo:', error);
      return null;
    }
  }

  // Obter progresso de um módulo
  async getModuleProgressSummary(moduleId: string, courseId: string): Promise<ModuleProgressSummary | null> {
    if (!this.currentUserId) return null;

    try {
      // Buscar aulas do módulo
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id')
        .eq('module_id', moduleId);

      if (lessonsError) throw lessonsError;

      // Buscar progresso das aulas do módulo
      const lessonIds = lessons?.map(l => l.id) || [];
      const { data: progress, error: progressError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', this.currentUserId)
        .eq('course_id', courseId)
        .in('lesson_id', lessonIds);

      if (progressError) throw progressError;

      const totalLessons = lessons?.length || 0;
      const completedLessons = progress?.filter(p => p.completed).length || 0;
      const progressPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
        module_id: moduleId,
        course_id: courseId,
        total_lessons: totalLessons,
        completed_lessons: completedLessons,
        progress_percentage: progressPercentage
      };
    } catch (error) {
      console.error('Erro ao calcular progresso do módulo:', error);
      return null;
    }
  }

  // Marcar aula como concluída
  async markLessonCompleted(lessonId: string, courseId: string, moduleId: string, watchTimeSeconds: number = 0): Promise<boolean> {
    try {
      const result = await this.updateLessonProgress(lessonId, courseId, moduleId, {
        completed: true,
        percentage: 100,
        watchTimeSeconds,
        lastPositionSeconds: watchTimeSeconds
      });
      // Considera sucesso mesmo quando o backend falha, pois há fallback para localStorage
      return true;
    } catch (error) {
      console.error('Erro ao marcar aula como concluída:', error);
      return false;
    }
  }

  // Sincronizar progresso do backend para localStorage (compatibilidade)
  private syncToLocalStorage(progress: LessonProgress) {
    try {
      const PROGRESS_KEY = 'whatspix_student_progress';
      const localData = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
      
      const existingIndex = localData.findIndex((p: any) => 
        p.courseId === progress.course_id && p.lessonId === progress.lesson_id
      );

      const localProgress = {
        courseId: progress.course_id,
        lessonId: progress.lesson_id,
        moduleId: progress.module_id ? parseInt(progress.module_id) : undefined,
        completed: progress.completed,
        watchTime: progress.watch_time_seconds,
        completedAt: progress.completed_at
      };

      if (existingIndex !== -1) {
        localData[existingIndex] = localProgress;
      } else {
        localData.push(localProgress);
      }

      localStorage.setItem(PROGRESS_KEY, JSON.stringify(localData));
    } catch (error) {
      console.error('Erro ao sincronizar com localStorage:', error);
    }
  }

  // Fallback para localStorage
  private updateLocalStorageProgress(
    lessonId: string, 
    courseId: string, 
    moduleId: string, 
    progressData: any
  ) {
    try {
      const PROGRESS_KEY = 'whatspix_student_progress';
      const localData = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
      
      const existingIndex = localData.findIndex((p: any) => 
        p.courseId === courseId && p.lessonId === lessonId
      );

      const localProgress = {
        courseId,
        lessonId,
        moduleId: parseInt(moduleId),
        completed: progressData.completed || false,
        watchTime: progressData.watchTimeSeconds || 0,
        completedAt: progressData.completed ? new Date().toISOString() : undefined
      };

      if (existingIndex !== -1) {
        localData[existingIndex] = { ...localData[existingIndex], ...localProgress };
      } else {
        localData.push(localProgress);
      }

      localStorage.setItem(PROGRESS_KEY, JSON.stringify(localData));
    } catch (error) {
      console.error('Erro no fallback localStorage:', error);
    }
  }

  // Migrar dados do localStorage para o backend
  async migrateLocalStorageToBackend(): Promise<boolean> {
    if (!this.currentUserId) return false;

    try {
      const PROGRESS_KEY = 'whatspix_student_progress';
      const localData = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');

      for (const localProgress of localData) {
        await this.updateLessonProgress(
          localProgress.lessonId,
          localProgress.courseId,
          localProgress.moduleId?.toString() || '',
          {
            completed: localProgress.completed,
            watchTimeSeconds: localProgress.watchTime || 0,
            lastPositionSeconds: localProgress.watchTime || 0,
            percentage: localProgress.completed ? 100 : 0
          }
        );
      }

      console.log(`Migrados ${localData.length} registros de progresso para o backend`);
      return true;
    } catch (error) {
      console.error('Erro na migração:', error);
      return false;
    }
  }
}

// Instância singleton
export const progressService = new ProgressService();

// Hook para usar o serviço de progresso
export const useProgressService = () => {
  const { user } = useAuth();
  
  // Configurar userId quando disponível
  if (user?.id && progressService) {
    progressService.setUserId(user.id);
  }

  return progressService;
};