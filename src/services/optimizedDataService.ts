// Serviço de Dados Otimizado com Queries Eficientes
import { supabase } from '../lib/supabase';
import { cacheService, CacheType } from './cacheService';
import { errorService, handleAsyncError } from './errorService';
import { Module, Lesson } from '../types/courseTypes';

// Interfaces para dados otimizados
export interface OptimizedCourse {
  id: string;
  title: string;
  description: string;
  instructor: string;
  duration: string;
  level: string;
  thumbnail: string;
  students: number;
  rating: number;
  price: string;
  published: boolean;
  created_at: string;
  modules?: OptimizedModule[];
  lessons_count?: number;
  completion_rate?: number;
}

export interface OptimizedModule {
  id: string;
  course_id: string;
  name: string;
  title: string;
  description: string;
  image: string;
  order_index: number;
  lessons?: OptimizedLesson[];
  lessons_count?: number;
}

export interface OptimizedLesson {
  id: string;
  module_id: string;
  title: string;
  video_url: string;
  duration: string;
  order_index: number;
  published: boolean;
  completed?: boolean;
  watch_time?: number;
}

// Classe para gerenciamento de dados otimizado
export class OptimizedDataService {
  private static instance: OptimizedDataService;

  private constructor() {}

  // Singleton pattern
  public static getInstance(): OptimizedDataService {
    if (!OptimizedDataService.instance) {
      OptimizedDataService.instance = new OptimizedDataService();
    }
    return OptimizedDataService.instance;
  }

  // Obter cursos publicados com módulos e aulas (QUERY ÚNICA)
  public async getPublishedCoursesWithModules(): Promise<OptimizedCourse[]> {
    const cacheKey = 'published_courses_with_modules';
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<OptimizedCourse[]>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Query única com JOINs para obter tudo de uma vez
      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          course_modules!course_modules_course_id_fkey (
            id,
            name,
            title,
            description,
            image,
            order_index,
            lessons!lessons_module_id_fkey (
              id,
              title,
              video_url,
              duration,
              order_index,
              published
            )
          )
        `)
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      // Processar dados para formato otimizado
      const optimizedCourses: OptimizedCourse[] = data.map(course => {
        const modules: OptimizedModule[] = (course.course_modules || [])
          .filter((module: any) => module !== null)
          .map((module: any) => ({
            id: module.id,
            course_id: course.id,
            name: module.name,
            title: module.title,
            description: module.description,
            image: module.image,
            order_index: module.order_index,
            lessons_count: module.lessons?.length || 0,
            lessons: (module.lessons || [])
              .filter((lesson: any) => lesson !== null)
              .map((lesson: any) => ({
                id: lesson.id,
                module_id: module.id,
                title: lesson.title,
                video_url: lesson.video_url,
                duration: lesson.duration,
                order_index: lesson.order_index,
                published: lesson.published
              }))
          }));

        return {
          id: course.id,
          title: course.title,
          description: course.description,
          instructor: course.instructor,
          duration: course.duration,
          level: course.level,
          thumbnail: course.thumbnail,
          students: course.students,
          rating: course.rating,
          price: course.price,
          published: course.published,
          created_at: course.created_at,
          modules,
          lessons_count: modules.reduce((total, module) => total + (module.lessons_count || 0), 0)
        };
      });

      // Salvar no cache
      await cacheService.set(cacheKey, optimizedCourses, {
        ttl: 600, // 10 minutos
        type: CacheType.MEMORY
      });

      return optimizedCourses;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao carregar cursos com módulos',
        { operation: 'getPublishedCoursesWithModules' }
      );
    }
  }

  // Obter progresso do usuário com detalhes do curso (QUERY ÚNICA)
  public async getUserProgressWithDetails(userId: string): Promise<any[]> {
    const cacheKey = `user_progress_${userId}`;
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<any[]>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Query única com JOINs para obter progresso com detalhes
      const { data, error } = await supabase
        .from('student_progress')
        .select(`
          *,
          lessons!student_progress_lesson_id_fkey (
            title,
            duration,
            course_modules!lessons_module_id_fkey (
              title,
              courses!course_modules_course_id_fkey (
                title,
                instructor
              )
            )
          )
        `)
        .eq('user_id', userId)
        .order('completed_at', { ascending: false });

      if (error) {
        throw error;
      }

      // Salvar no cache
      await cacheService.set(cacheKey, data, {
        ttl: 300, // 5 minutos
        type: CacheType.MEMORY
      });

      return data;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao carregar progresso do usuário',
        { userId, operation: 'getUserProgressWithDetails' }
      );
    }
  }

  // Obter posts do fórum com detalhes do autor (QUERY ÚNICA)
  public async getForumPostsWithAuthors(limit = 20, offset = 0): Promise<any[]> {
    const cacheKey = `forum_posts_${limit}_${offset}`;
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<any[]>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Query única com JOIN para obter posts com detalhes do autor
      const { data, error } = await supabase
        .from('forum_posts')
        .select(`
          *,
          profiles!forum_posts_author_id_fkey (
            username,
            display_name,
            avatar_url,
            level
          )
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw error;
      }

      // Salvar no cache
      await cacheService.set(cacheKey, data, {
        ttl: 180, // 3 minutos
        type: 'MEMORY'
      });

      return data;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao carregar posts do fórum',
        { limit, offset, operation: 'getForumPostsWithAuthors' }
      );
    }
  }

  // Obter estatísticas do curso (QUERY ÚNICA)
  public async getCourseStatistics(courseId: string): Promise<any> {
    const cacheKey = `course_stats_${courseId}`;
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<any>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Query única com agregações para obter estatísticas
      const { data, error } = await supabase
        .rpc('get_course_statistics', { course_id: courseId });

      if (error) {
        throw error;
      }

      // Salvar no cache
      await cacheService.set(cacheKey, data, {
        ttl: 600, // 10 minutos
        type: CacheType.MEMORY
      });

      return data;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao carregar estatísticas do curso',
        { courseId, operation: 'getCourseStatistics' }
      );
    }
  }

  // Buscar cursos com filtros (QUERY OTIMIZADA)
  public async searchCourses(query: string, filters: any = {}): Promise<OptimizedCourse[]> {
    const cacheKey = `search_courses_${JSON.stringify({ query, filters })}`;
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<OptimizedCourse[]>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Construir query dinâmica baseada nos filtros
      let dbQuery = supabase
        .from('courses')
        .select('id, title, description, instructor, duration, level, thumbnail, students, rating, price, published, created_at')
        .eq('published', true);

      // Adicionar filtros
      if (filters.level) {
        dbQuery = dbQuery.eq('level', filters.level);
      }

      if (filters.instructor) {
        dbQuery = dbQuery.ilike('instructor', `%${filters.instructor}%`);
      }

      if (filters.priceRange) {
        dbQuery = dbQuery
          .gte('price', filters.priceRange.min)
          .lte('price', filters.priceRange.max);
      }

      // Adicionar busca de texto
      if (query) {
        dbQuery = dbQuery.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
      }

      const { data, error } = await dbQuery;

      if (error) {
        throw error;
      }

      // Salvar no cache
      await cacheService.set(cacheKey, data, {
        ttl: 300, // 5 minutos
        type: CacheType.MEMORY
      });

      return data;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao buscar cursos',
        { query, filters, operation: 'searchCourses' }
      );
    }
  }

  // Obter dados do dashboard (QUERY ÚNICA)
  public async getDashboardData(userId: string): Promise<any> {
    const cacheKey = `dashboard_data_${userId}`;
    
    // Tentar obter do cache primeiro
    const cachedData = await cacheService.get<any>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // Executar múltiplas queries em paralelo para melhor performance
      const [
        coursesResult,
        progressResult,
        postsResult,
        bookmarksResult
      ] = await Promise.all([
        // Cursos publicados
        supabase
          .from('courses')
          .select('id, title, thumbnail, students, rating')
          .eq('published', true)
          .limit(5),
        
        // Progresso do usuário
        supabase
          .from('student_progress')
          .select('course_id, completed, completed_at')
          .eq('user_id', userId),
        
        // Posts recentes
        supabase
          .from('forum_posts')
          .select('id, title, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
        
        // Bookmarks do usuário
        supabase
          .from('bookmarks')
          .select(`
            id,
            course_id,
            lesson_id,
            position,
            created_at,
            courses!bookmarks_course_id_fkey (
              title,
              thumbnail
            ),
            lessons!bookmarks_lesson_id_fkey (
              title,
              duration
            )
          `)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(5)
      ]);

      // Verificar erros
      const errors = [
        coursesResult.error,
        progressResult.error,
        postsResult.error,
        bookmarksResult.error
      ].filter(Boolean);

      if (errors.length > 0) {
        throw new Error(`Erros nas queries: ${errors.map((e: any) => e?.message || 'Erro desconhecido').join(', ')}`);
      }

      // Consolidar dados
      const dashboardData = {
        courses: coursesResult.data || [],
        progress: progressResult.data || [],
        posts: postsResult.data || [],
        bookmarks: bookmarksResult.data || []
      };

      // Salvar no cache
      await cacheService.set(cacheKey, dashboardData, {
        ttl: 180, // 3 minutos
        type: CacheType.MEMORY
      });

      return dashboardData;
    } catch (error) {
      throw handleAsyncError(
        () => Promise.reject(error),
        'Erro ao carregar dados do dashboard',
        { userId, operation: 'getDashboardData' }
      );
    }
  }

  // Invalidar cache específico
  public async invalidateCache(pattern: string): Promise<void> {
    try {
      // Limpar cache do serviço
      const stats = cacheService.getStats();
      
      // Se houver itens no cache, limpar os que correspondem ao padrão
      if (stats.totalItems > 0) {
        // Implementar limpeza seletiva baseada no padrão
        console.log(`Invalidando cache com padrão: ${pattern}`);
        
        // Por enquanto, limpar todo o cache
        // Em uma implementação mais avançada, poderíamos limpar apenas as chaves que correspondem
        cacheService.clear();
      }
    } catch (error) {
      errorService.createError(
        'Erro ao invalidar cache',
        error,
        { pattern }
      );
    }
  }

  // Pré-carregar dados comuns
  public async preloadCommonData(): Promise<void> {
    try {
      // Carregar dados em paralelo para melhor performance
      await Promise.all([
        this.getPublishedCoursesWithModules(),
        this.getForumPostsWithAuthors(10, 0)
      ]);
    } catch (error) {
      errorService.createError(
        'Erro ao pré-carregar dados comuns',
        error
      );
    }
  }
}

// Instância global do serviço de dados otimizado
export const optimizedDataService = OptimizedDataService.getInstance();

// Hook personalizado para usar o serviço de dados otimizado
export const useOptimizedDataService = () => {
  return {
    getPublishedCoursesWithModules: optimizedDataService.getPublishedCoursesWithModules.bind(optimizedDataService),
    getUserProgressWithDetails: optimizedDataService.getUserProgressWithDetails.bind(optimizedDataService),
    getForumPostsWithAuthors: optimizedDataService.getForumPostsWithAuthors.bind(optimizedDataService),
    getCourseStatistics: optimizedDataService.getCourseStatistics.bind(optimizedDataService),
    searchCourses: optimizedDataService.searchCourses.bind(optimizedDataService),
    getDashboardData: optimizedDataService.getDashboardData.bind(optimizedDataService),
    invalidateCache: optimizedDataService.invalidateCache.bind(optimizedDataService),
    preloadCommonData: optimizedDataService.preloadCommonData.bind(optimizedDataService)
  };
};

// Exportar serviço
export default optimizedDataService;