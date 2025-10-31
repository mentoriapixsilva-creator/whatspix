import { supabase } from '../lib/supabase';
import { Module, Lesson } from '../types/courseTypes';
import { Profile, Badge, UserBadge, ForumPost, ForumComment, ForumLike, Offer, Creative, Notification } from '../types/database';

// Interfaces para Supabase
export interface SupabaseCourse {
  id: string;
  title: string;
  description: string;
  instructor: string;
  duration: string;
  level: string;
  thumbnail?: string;
  students: number;
  rating: number;
  price: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupabaseCourseModule {
  id: string;
  course_id: string;
  name: string;
  title: string;
  description: string;
  image: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface SupabaseLesson {
  id: string;
  module_id: string;
  title: string;
  video_url: string;
  duration: string;
  order_index: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupabaseStudentProgress {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: string;
  completed: boolean;
  watch_time: number;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface SupabaseBookmark {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: string;
  position: number;
  created_at: string;
}

// Serviços de Cursos
export const coursesService = {
  // Buscar todos os cursos publicados
  async getPublishedCourses(): Promise<SupabaseCourse[]> {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('published', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar cursos:', error);
      return [];
    }

    return data || [];
  },

  // Buscar todos os cursos (admin)
  async getAllCourses(): Promise<SupabaseCourse[]> {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar todos os cursos:', error);
      return [];
    }

    return data || [];
  },

  // Criar novo curso
  async createCourse(course: Omit<SupabaseCourse, 'id' | 'created_at' | 'updated_at'>): Promise<SupabaseCourse | null> {
    const { data, error } = await supabase
      .from('courses')
      .insert([course])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar curso:', error);
      return null;
    }

    return data;
  },

  // Atualizar curso
  async updateCourse(id: string, updates: Partial<SupabaseCourse>): Promise<SupabaseCourse | null> {
    const { data, error } = await supabase
      .from('courses')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar curso:', error);
      return null;
    }

    return data;
  },

  // Deletar curso
  async deleteCourse(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao deletar curso:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Módulos
export const modulesService = {
  // Buscar módulos de um curso
  async getCourseModules(courseId: string): Promise<SupabaseCourseModule[]> {
    const { data, error } = await supabase
      .from('course_modules')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Erro ao buscar módulos:', error);
      return [];
    }

    return data || [];
  },

  // Criar novo módulo
  async createModule(module: Omit<SupabaseCourseModule, 'id' | 'created_at' | 'updated_at'>): Promise<SupabaseCourseModule | null> {
    const { data, error } = await supabase
      .from('course_modules')
      .insert([module])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar módulo:', error);
      return null;
    }

    return data;
  },

  // Atualizar módulo
  async updateModule(id: string, updates: Partial<SupabaseCourseModule>): Promise<SupabaseCourseModule | null> {
    const { data, error } = await supabase
      .from('course_modules')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar módulo:', error);
      return null;
    }

    return data;
  },

  // Deletar módulo
  async deleteModule(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('course_modules')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao deletar módulo:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Aulas
export const lessonsService = {
  // Buscar aulas de um módulo
  async getModuleLessons(moduleId: string): Promise<SupabaseLesson[]> {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('module_id', moduleId)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Erro ao buscar aulas:', error);
      return [];
    }

    return data || [];
  },

  // Buscar todas as aulas publicadas
  async getPublishedLessons(): Promise<SupabaseLesson[]> {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('published', true)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Erro ao buscar aulas publicadas:', error);
      return [];
    }

    return data || [];
  },

  // Criar nova aula
  async createLesson(lesson: Omit<SupabaseLesson, 'id' | 'created_at' | 'updated_at'>): Promise<SupabaseLesson | null> {
    const { data, error } = await supabase
      .from('lessons')
      .insert([lesson])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar aula:', error);
      return null;
    }

    return data;
  },

  // Atualizar aula
  async updateLesson(id: string, updates: Partial<SupabaseLesson>): Promise<SupabaseLesson | null> {
    const { data, error } = await supabase
      .from('lessons')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar aula:', error);
      return null;
    }

    return data;
  },

  // Deletar aula
  async deleteLesson(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('lessons')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao deletar aula:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Progresso do Estudante
export const progressService = {
  // Buscar progresso do usuário
  async getUserProgress(userId: string): Promise<SupabaseStudentProgress[]> {
    const { data, error } = await supabase
      .from('student_progress')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      console.error('Erro ao buscar progresso:', error);
      return [];
    }

    return data || [];
  },

  // Buscar progresso de um curso específico
  async getCourseProgress(userId: string, courseId: string): Promise<SupabaseStudentProgress[]> {
    const { data, error } = await supabase
      .from('student_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('course_id', courseId);

    if (error) {
      console.error('Erro ao buscar progresso do curso:', error);
      return [];
    }

    return data || [];
  },

  // Atualizar progresso de uma aula
  async updateLessonProgress(
    userId: string,
    courseId: string,
    lessonId: string,
    progress: { completed?: boolean; watch_time?: number }
  ): Promise<SupabaseStudentProgress | null> {
    // Verificar se já existe progresso para esta aula
    const { data: existing } = await supabase
      .from('student_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .single();

    const progressData = {
      user_id: userId,
      course_id: courseId,
      lesson_id: lessonId,
      completed: progress.completed || false,
      watch_time: progress.watch_time || 0,
      completed_at: progress.completed ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    };

    if (existing) {
      // Atualizar progresso existente
      const { data, error } = await supabase
        .from('student_progress')
        .update(progressData)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) {
        console.error('Erro ao atualizar progresso:', error);
        return null;
      }

      return data;
    } else {
      // Criar novo progresso
      const { data, error } = await supabase
        .from('student_progress')
        .insert([progressData])
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar progresso:', error);
        return null;
      }

      return data;
    }
  }
};

// Serviços de Bookmarks
export const bookmarksService = {
  // Buscar bookmarks do usuário
  async getUserBookmarks(userId: string): Promise<SupabaseBookmark[]> {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar bookmarks:', error);
      return [];
    }

    return data || [];
  },

  // Adicionar bookmark
  async addBookmark(
    userId: string,
    courseId: string,
    lessonId: string,
    position: number = 0
  ): Promise<SupabaseBookmark | null> {
    const { data, error } = await supabase
      .from('bookmarks')
      .insert([{
        user_id: userId,
        course_id: courseId,
        lesson_id: lessonId,
        position
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao adicionar bookmark:', error);
      return null;
    }

    return data;
  },

  // Remover bookmark
  async removeBookmark(bookmarkId: string): Promise<boolean> {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('id', bookmarkId);

    if (error) {
      console.error('Erro ao remover bookmark:', error);
      return false;
    }

    return true;
  }
};

// Função para converter dados do localStorage para Supabase (migração)
export const migrationService = {
  // Migrar cursos do localStorage para Supabase
  async migrateCourses(): Promise<void> {
    try {
      // Buscar dados do localStorage
      const adminCoursesData = localStorage.getItem('whatspix_admin_courses');
      if (!adminCoursesData) return;

      const localCourses = JSON.parse(adminCoursesData);
      
      for (const course of localCourses) {
        // Verificar se o curso já existe no Supabase
        const { data: existing } = await supabase
          .from('courses')
          .select('id')
          .eq('title', course.title)
          .single();

        if (!existing) {
          // Criar curso no Supabase
          const { data: newCourse } = await supabase
            .from('courses')
            .insert([{
              title: course.title,
              description: course.description,
              instructor: course.instructor,
              duration: course.duration,
              level: course.level,
              thumbnail: course.thumbnail,
              students: course.students || 0,
              rating: course.rating || 0,
              price: course.price,
              published: course.published || false
            }])
            .select()
            .single();

          if (newCourse && course.modules) {
            // Migrar módulos
            for (const module of course.modules) {
              const { data: newModule } = await supabase
                .from('course_modules')
                .insert([{
                  course_id: newCourse.id,
                  name: module.name,
                  title: module.title,
                  description: module.description,
                  image: module.image,
                  order_index: module.order || 1
                }])
                .select()
                .single();

              if (newModule && module.lessons) {
                // Migrar aulas
                for (const lesson of module.lessons) {
                  await supabase
                    .from('lessons')
                    .insert([{
                      module_id: newModule.id,
                      title: lesson.title,
                      video_url: lesson.videoUrl,
                      duration: lesson.duration,
                      order_index: lesson.id,
                      published: lesson.published || false
                    }]);
                }
              }
            }
          }
        }
      }

      console.log('Migração de cursos concluída com sucesso!');
    } catch (error) {
      console.error('Erro na migração de cursos:', error);
    }
  },

  // Migrar progresso do estudante
  async migrateStudentProgress(userId: string): Promise<void> {
    try {
      const progressData = localStorage.getItem('whatspix_student_progress');
      if (!progressData) return;

      const localProgress = JSON.parse(progressData);
      
      for (const progress of localProgress) {
        // Verificar se já existe no Supabase
        const { data: existing } = await supabase
          .from('student_progress')
          .select('id')
          .eq('user_id', userId)
          .eq('lesson_id', progress.lessonId)
          .single();

        if (!existing) {
          await supabase
            .from('student_progress')
            .insert([{
              user_id: userId,
              course_id: progress.courseId,
              lesson_id: progress.lessonId,
              completed: progress.completed,
              watch_time: progress.watchTime || 0,
              completed_at: progress.completedAt
            }]);
        }
      }

      console.log('Migração de progresso concluída com sucesso!');
    } catch (error) {
      console.error('Erro na migração de progresso:', error);
    }
  },

  // Migrar bookmarks
  async migrateBookmarks(userId: string): Promise<void> {
    try {
      const bookmarksData = localStorage.getItem('whatspix_student_bookmarks');
      if (!bookmarksData) return;

      const localBookmarks = JSON.parse(bookmarksData);
      
      for (const bookmark of localBookmarks) {
        // Verificar se já existe no Supabase
        const { data: existing } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('user_id', userId)
          .eq('lesson_id', bookmark.lessonId)
          .single();

        if (!existing) {
          await supabase
            .from('bookmarks')
            .insert([{
              user_id: userId,
              course_id: bookmark.courseId,
              lesson_id: bookmark.lessonId,
              position: bookmark.position || 0
            }]);
        }
      }

      console.log('Migração de bookmarks concluída com sucesso!');
    } catch (error) {
      console.error('Erro na migração de bookmarks:', error);
    }
  }
};

// Serviços de Perfis de Usuário
export const profilesService = {
  // Buscar perfil pelo ID
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Erro ao buscar perfil:', error);
      return null;
    }

    return data;
  },

  // Criar novo perfil
  async createProfile(profile: Omit<Profile, 'created_at' | 'updated_at'>): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .insert([{
        ...profile,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar perfil:', error);
      return null;
    }

    return data;
  },

  // Atualizar perfil
  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar perfil:', error);
      return null;
    }

    return data;
  },

  // Buscar todos os perfis (admin)
  async getAllProfiles(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar perfis:', error);
      return [];
    }

    return data || [];
  }
};

// Serviços de Badges
export const badgesService = {
  // Buscar todos os badges
  async getAllBadges(): Promise<Badge[]> {
    const { data, error } = await supabase
      .from('badges')
      .select('*')
      .order('points', { ascending: true });

    if (error) {
      console.error('Erro ao buscar badges:', error);
      return [];
    }

    return data || [];
  },

  // Buscar badges do usuário
  async getUserBadges(userId: string): Promise<(UserBadge & { badges: Badge })[]> {
    const { data, error } = await supabase
      .from('user_badges')
      .select(`
        *,
        badges (*)
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar badges do usuário:', error);
      return [];
    }

    return data || [];
  },

  // Adicionar badge ao usuário
  async addUserBadge(userId: string, badgeId: string): Promise<UserBadge | null> {
    const { data, error } = await supabase
      .from('user_badges')
      .insert([{
        user_id: userId,
        badge_id: badgeId,
        earned_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao adicionar badge ao usuário:', error);
      return null;
    }

    return data;
  }
};

// Serviços de Fórum
export const forumService = {
  // Buscar posts do fórum
  async getPosts(category?: string): Promise<(ForumPost & { profiles: Profile })[]> {
    let query = supabase
      .from('forum_posts')
      .select(`
        *,
        profiles (*)
      `)
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Erro ao buscar posts do fórum:', error);
      return [];
    }

    return data || [];
  },

  // Buscar post por ID
  async getPostById(postId: string): Promise<(ForumPost & { profiles: Profile }) | null> {
    const { data, error } = await supabase
      .from('forum_posts')
      .select(`
        *,
        profiles (*)
      `)
      .eq('id', postId)
      .single();

    if (error) {
      console.error('Erro ao buscar post:', error);
      return null;
    }

    return data;
  },

  // Criar novo post
  async createPost(post: Omit<ForumPost, 'id' | 'created_at' | 'updated_at' | 'views' | 'likes'>): Promise<ForumPost | null> {
    const { data, error } = await supabase
      .from('forum_posts')
      .insert([{
        ...post,
        views: 0,
        likes: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar post:', error);
      return null;
    }

    return data;
  },

  // Atualizar post
  async updatePost(postId: string, updates: Partial<ForumPost>): Promise<ForumPost | null> {
    const { data, error } = await supabase
      .from('forum_posts')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', postId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar post:', error);
      return null;
    }

    return data;
  },

  // Deletar post
  async deletePost(postId: string): Promise<boolean> {
    const { error } = await supabase
      .from('forum_posts')
      .delete()
      .eq('id', postId);

    if (error) {
      console.error('Erro ao deletar post:', error);
      return false;
    }

    return true;
  },

  // Incrementar visualizações
  async incrementViews(postId: string): Promise<boolean> {
    const { error } = await supabase
      .rpc('increment_post_views', { post_id: postId });

    if (error) {
      console.error('Erro ao incrementar visualizações:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Comentários do Fórum
export const commentsService = {
  // Buscar comentários de um post
  async getPostComments(postId: string): Promise<(ForumComment & { profiles: Profile })[]> {
    const { data, error } = await supabase
      .from('forum_comments')
      .select(`
        *,
        profiles (*)
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar comentários:', error);
      return [];
    }

    return data || [];
  },

  // Criar comentário
  async createComment(comment: Omit<ForumComment, 'id' | 'created_at' | 'updated_at' | 'likes'>): Promise<ForumComment | null> {
    const { data, error } = await supabase
      .from('forum_comments')
      .insert([{
        ...comment,
        likes: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar comentário:', error);
      return null;
    }

    return data;
  },

  // Atualizar comentário
  async updateComment(commentId: string, updates: Partial<ForumComment>): Promise<ForumComment | null> {
    const { data, error } = await supabase
      .from('forum_comments')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', commentId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar comentário:', error);
      return null;
    }

    return data;
  },

  // Deletar comentário
  async deleteComment(commentId: string): Promise<boolean> {
    const { error } = await supabase
      .from('forum_comments')
      .delete()
      .eq('id', commentId);

    if (error) {
      console.error('Erro ao deletar comentário:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Likes do Fórum
export const likesService = {
  // Verificar se usuário deu like
  async hasUserLiked(postId: string, userId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('forum_likes')
      .select('*')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Erro ao verificar like:', error);
      return false;
    }

    return !!data;
  },

  // Dar like em post
  async likePost(postId: string, userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('forum_likes')
      .insert([{
        post_id: postId,
        user_id: userId,
        created_at: new Date().toISOString()
      }]);

    if (error) {
      console.error('Erro ao dar like:', error);
      return false;
    }

    // Atualizar contador de likes no post
    await supabase.rpc('increment_post_likes', { post_id: postId });

    return true;
  },

  // Remover like de post
  async unlikePost(postId: string, userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('forum_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);

    if (error) {
      console.error('Erro ao remover like:', error);
      return false;
    }

    // Atualizar contador de likes no post
    await supabase.rpc('decrement_post_likes', { post_id: postId });

    return true;
  }
};

// Serviços de Ofertas
export const offersService = {
  // Buscar todas as ofertas
  async getAllOffers(): Promise<(Offer & { profiles: Profile })[]> {
    const { data, error } = await supabase
      .from('offers')
      .select(`
        *,
        profiles (*)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar ofertas:', error);
      return [];
    }

    return data || [];
  },

  // Buscar oferta por ID
  async getOfferById(offerId: string): Promise<(Offer & { profiles: Profile }) | null> {
    const { data, error } = await supabase
      .from('offers')
      .select(`
        *,
        profiles (*)
      `)
      .eq('id', offerId)
      .single();

    if (error) {
      console.error('Erro ao buscar oferta:', error);
      return null;
    }

    return data;
  },

  // Criar nova oferta
  async createOffer(offer: Omit<Offer, 'id' | 'created_at' | 'updated_at'>): Promise<Offer | null> {
    const { data, error } = await supabase
      .from('offers')
      .insert([{
        ...offer,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar oferta:', error);
      return null;
    }

    return data;
  },

  // Atualizar oferta
  async updateOffer(offerId: string, updates: Partial<Offer>): Promise<Offer | null> {
    const { data, error } = await supabase
      .from('offers')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', offerId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar oferta:', error);
      return null;
    }

    return data;
  },

  // Deletar oferta
  async deleteOffer(offerId: string): Promise<boolean> {
    const { error } = await supabase
      .from('offers')
      .delete()
      .eq('id', offerId);

    if (error) {
      console.error('Erro ao deletar oferta:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Criativos
export const creativesService = {
  // Buscar todos os criativos
  async getAllCreatives(): Promise<(Creative & { profiles: Profile })[]> {
    const { data, error } = await supabase
      .from('creatives')
      .select(`
        *,
        profiles (*)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar criativos:', error);
      return [];
    }

    return data || [];
  },

  // Buscar criativo por ID
  async getCreativeById(creativeId: string): Promise<(Creative & { profiles: Profile }) | null> {
    const { data, error } = await supabase
      .from('creatives')
      .select(`
        *,
        profiles (*)
      `)
      .eq('id', creativeId)
      .single();

    if (error) {
      console.error('Erro ao buscar criativo:', error);
      return null;
    }

    return data;
  },

  // Criar novo criativo
  async createCreative(creative: Omit<Creative, 'id' | 'created_at' | 'updated_at' | 'downloads'>): Promise<Creative | null> {
    const { data, error } = await supabase
      .from('creatives')
      .insert([{
        ...creative,
        downloads: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar criativo:', error);
      return null;
    }

    return data;
  },

  // Atualizar criativo
  async updateCreative(creativeId: string, updates: Partial<Creative>): Promise<Creative | null> {
    const { data, error } = await supabase
      .from('creatives')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', creativeId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar criativo:', error);
      return null;
    }

    return data;
  },

  // Deletar criativo
  async deleteCreative(creativeId: string): Promise<boolean> {
    const { error } = await supabase
      .from('creatives')
      .delete()
      .eq('id', creativeId);

    if (error) {
      console.error('Erro ao deletar criativo:', error);
      return false;
    }

    return true;
  },

  // Incrementar downloads
  async incrementDownloads(creativeId: string): Promise<boolean> {
    const { error } = await supabase
      .rpc('increment_creative_downloads', { creative_id: creativeId });

    if (error) {
      console.error('Erro ao incrementar downloads:', error);
      return false;
    }

    return true;
  }
};

// Serviços de Notificações
export const notificationsService = {
  // Buscar notificações do usuário
  async getUserNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar notificações:', error);
      return [];
    }

    return data || [];
  },

  // Criar notificação
  async createNotification(notification: Omit<Notification, 'id' | 'created_at'>): Promise<Notification | null> {
    const { data, error } = await supabase
      .from('notifications')
      .insert([{
        ...notification,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar notificação:', error);
      return null;
    }

    return data;
  },

  // Marcar notificação como lida
  async markAsRead(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);

    if (error) {
      console.error('Erro ao marcar notificação como lida:', error);
      return false;
    }

    return true;
  },

  // Marcar todas as notificações do usuário como lidas
  async markAllAsRead(userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId);

    if (error) {
      console.error('Erro ao marcar todas notificações como lidas:', error);
      return false;
    }

    return true;
  },

  // Deletar notificação
  async deleteNotification(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      console.error('Erro ao deletar notificação:', error);
      return false;
    }

    return true;
  }
};