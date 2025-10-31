import { supabase } from '../lib/supabase';
import { profilesService, coursesService, modulesService, lessonsService, migrationService as supabaseMigrationService } from './supabaseService';
import { Profile } from '../types/database';

// Interface para dados do localStorage
interface LocalStorageData {
  whatspix_session?: string;
  whatspix_profile?: string;
  whatspix_admin_courses?: string;
  whatspix_shared_courses?: string;
  whatspix_student_progress?: string;
  whatspix_student_bookmarks?: string;
  whatspix_course_data?: string;
  whatspix_course_stats?: string;
}

// Classe para gerenciar migração de dados
export class MigrationService {
  // Verificar se há dados para migrar
  hasDataToMigrate(): boolean {
    const keys = [
      'whatspix_session',
      'whatspix_profile',
      'whatspix_admin_courses',
      'whatspix_shared_courses',
      'whatspix_student_progress',
      'whatspix_student_bookmarks',
      'whatspix_course_data',
      'whatspix_course_stats'
    ];

    return keys.some(key => localStorage.getItem(key) !== null);
  }

  // Obter todos os dados do localStorage
  private getLocalStorageData(): LocalStorageData {
    const data: LocalStorageData = {};
    const keys = [
      'whatspix_session',
      'whatspix_profile',
      'whatspix_admin_courses',
      'whatspix_shared_courses',
      'whatspix_student_progress',
      'whatspix_student_bookmarks',
      'whatspix_course_data',
      'whatspix_course_stats'
    ];
    
    keys.forEach((key: string) => {
      const value = localStorage.getItem(key);
      if (value) {
        (data as any)[key] = value;
      }
    });

    return data;
  }

  // Migrar perfil do usuário
  async migrateProfile(): Promise<boolean> {
    try {
      const profileData = localStorage.getItem('whatspix_profile');
      if (!profileData) return true;

      const localProfile: Profile = JSON.parse(profileData);
      
      // Verificar se o perfil já existe no Supabase
      const existingProfile = await profilesService.getProfile(localProfile.id);
      if (existingProfile) {
        console.log('Perfil já existe no Supabase');
        return true;
      }

      // Criar perfil no Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('Usuário não autenticado');
        return false;
      }

      const newProfile: Omit<Profile, 'created_at' | 'updated_at'> = {
        id: user.id,
        username: localProfile.username,
        display_name: localProfile.display_name,
        bio: localProfile.bio,
        reputation_points: localProfile.reputation_points,
        level: localProfile.level,
        avatar_url: localProfile.avatar_url,
      };

      const result = await profilesService.createProfile(newProfile);
      if (result) {
        console.log('Perfil migrado com sucesso');
        localStorage.removeItem('whatspix_profile'); // Remover após migração
        return true;
      }

      return false;
    } catch (error) {
      console.error('Erro ao migrar perfil:', error);
      return false;
    }
  }

  // Migrar cursos
  async migrateCourses(): Promise<boolean> {
    try {
      const coursesData = localStorage.getItem('whatspix_admin_courses');
      if (!coursesData) return true;

      const localCourses = JSON.parse(coursesData);
      
      for (const course of localCourses) {
        // Verificar se o curso já existe
        const { data: existingCourses } = await supabase
          .from('courses')
          .select('id')
          .eq('title', course.title);

        if (existingCourses && existingCourses.length > 0) {
          console.log(`Curso "${course.title}" já existe`);
          continue;
        }

        // Criar curso no Supabase
        const newCourse = await coursesService.createCourse({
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
        });

        if (newCourse && course.modules) {
          // Migrar módulos
          for (const module of course.modules) {
            const newModule = await modulesService.createModule({
              course_id: newCourse.id,
              name: module.name,
              title: module.title,
              description: module.description,
              image: module.image,
              order_index: module.order || 1
            });

            if (newModule && module.lessons) {
              // Migrar aulas
              for (const lesson of module.lessons) {
                await lessonsService.createLesson({
                  module_id: newModule.id,
                  title: lesson.title,
                  video_url: lesson.videoUrl,
                  duration: lesson.duration,
                  order_index: lesson.id,
                  published: lesson.published || false
                });
              }
            }
          }
        }
      }

      console.log('Cursos migrados com sucesso');
      localStorage.removeItem('whatspix_admin_courses'); // Remover após migração
      return true;
    } catch (error) {
      console.error('Erro ao migrar cursos:', error);
      return false;
    }
  }

  // Migrar progresso do estudante
  async migrateStudentProgress(userId: string): Promise<boolean> {
    try {
      const progressData = localStorage.getItem('whatspix_student_progress');
      if (!progressData) return true;

      const localProgress = JSON.parse(progressData);
      
      for (const progress of localProgress) {
        // Verificar se já existe
        const { data: existing } = await supabase
          .from('student_progress')
          .select('id')
          .eq('user_id', userId)
          .eq('lesson_id', progress.lessonId)
          .single();

        if (existing) continue;

        // Criar progresso no Supabase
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

      console.log('Progresso migrado com sucesso');
      localStorage.removeItem('whatspix_student_progress'); // Remover após migração
      return true;
    } catch (error) {
      console.error('Erro ao migrar progresso:', error);
      return false;
    }
  }

  // Migrar cursos compartilhados
  async migrateSharedCourses(): Promise<boolean> {
    try {
      const coursesData = localStorage.getItem('whatspix_shared_courses');
      if (!coursesData) return true;

      const localCourses = JSON.parse(coursesData);
      
      for (const course of localCourses) {
        // Verificar se o curso já existe
        const { data: existingCourses } = await supabase
          .from('courses')
          .select('id')
          .eq('title', course.title);

        if (existingCourses && existingCourses.length > 0) {
          console.log(`Curso compartilhado "${course.title}" já existe`);
          continue;
        }

        // Criar curso no Supabase
        await coursesService.createCourse({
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
        });
      }

      console.log('Cursos compartilhados migrados com sucesso');
      localStorage.removeItem('whatspix_shared_courses'); // Remover após migração
      return true;
    } catch (error) {
      console.error('Erro ao migrar cursos compartilhados:', error);
      return false;
    }
  }

  // Migrar bookmarks
  async migrateBookmarks(userId: string): Promise<boolean> {
    try {
      const bookmarksData = localStorage.getItem('whatspix_student_bookmarks');
      if (!bookmarksData) return true;

      const localBookmarks = JSON.parse(bookmarksData);
      
      for (const bookmark of localBookmarks) {
        // Verificar se já existe
        const { data: existing } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('user_id', userId)
          .eq('lesson_id', bookmark.lessonId)
          .single();

        if (existing) continue;

        // Criar bookmark no Supabase
        await supabase
          .from('bookmarks')
          .insert([{
            user_id: userId,
            course_id: bookmark.courseId,
            lesson_id: bookmark.lessonId,
            position: bookmark.position || 0
          }]);
      }

      console.log('Bookmarks migrados com sucesso');
      localStorage.removeItem('whatspix_student_bookmarks'); // Remover após migração
      return true;
    } catch (error) {
      console.error('Erro ao migrar bookmarks:', error);
      return false;
    }
  }

  // Executar migração completa
  async migrateAll(): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = [];
    let success = true;

    try {
      // Verificar se usuário está autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        errors.push('Usuário não está autenticado');
        return { success: false, errors };
      }

      console.log('Iniciando migração de dados...');

      // Migrar perfil
      const profileMigrated = await this.migrateProfile();
      if (!profileMigrated) {
        errors.push('Falha ao migrar perfil');
        success = false;
      }

      // Migrar cursos
      const coursesMigrated = await this.migrateCourses();
      if (!coursesMigrated) {
        errors.push('Falha ao migrar cursos');
        success = false;
      }

      // Migrar cursos compartilhados
      const sharedCoursesMigrated = await this.migrateSharedCourses();
      if (!sharedCoursesMigrated) {
        errors.push('Falha ao migrar cursos compartilhados');
        success = false;
      }

      // Migrar progresso
      const progressMigrated = await this.migrateStudentProgress(user.id);
      if (!progressMigrated) {
        errors.push('Falha ao migrar progresso');
        success = false;
      }

      // Migrar bookmarks
      const bookmarksMigrated = await this.migrateBookmarks(user.id);
      if (!bookmarksMigrated) {
        errors.push('Falha ao migrar bookmarks');
        success = false;
      }

      if (success) {
        console.log('Migração concluída com sucesso!');
        // Limpar dados do localStorage após migração bem-sucedida
        this.clearLocalStorageData();
      }

    } catch (error) {
      console.error('Erro durante migração:', error);
      errors.push(`Erro geral: ${error}`);
      success = false;
    }

    return { success, errors };
  }

  // Limpar dados do localStorage após migração
  private clearLocalStorageData(): void {
    const keysToKeep = ['temp_user_id']; // Manter ID temporário se existir
    
    const keysToRemove = [
      'whatspix_session',
      'whatspix_profile',
      'whatspix_admin_courses',
      'whatspix_shared_courses',
      'whatspix_student_progress',
      'whatspix_student_bookmarks',
      'whatspix_course_data',
      'whatspix_course_stats'
    ];

    keysToRemove.forEach(key => {
      if (!keysToKeep.includes(key)) {
        localStorage.removeItem(key);
      }
    });

    console.log('Dados do localStorage limpos após migração');
  }

  // Verificar status da migração
  async getMigrationStatus(): Promise<{
    hasData: boolean;
    profileMigrated: boolean;
    coursesMigrated: boolean;
    progressMigrated: boolean;
    bookmarksMigrated: boolean;
  }> {
    const hasData = this.hasDataToMigrate();
    
    let profileMigrated = false;
    let coursesMigrated = false;
    let progressMigrated = false;
    let bookmarksMigrated = false;

    if (hasData) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          // Verificar perfil
          const profile = await profilesService.getProfile(user.id);
          profileMigrated = !!profile;

          // Verificar cursos
          const { data: courses } = await supabase
            .from('courses')
            .select('id')
            .limit(1);
          coursesMigrated = !!(courses && courses.length > 0);

          // Verificar progresso
          const { data: progress } = await supabase
            .from('student_progress')
            .select('id')
            .eq('user_id', user.id)
            .limit(1);
          progressMigrated = !!(progress && progress.length > 0);

          // Verificar bookmarks
          const { data: bookmarks } = await supabase
            .from('bookmarks')
            .select('id')
            .eq('user_id', user.id)
            .limit(1);
          bookmarksMigrated = !!(bookmarks && bookmarks.length > 0);
        }
      } catch (error) {
        console.error('Erro ao verificar status da migração:', error);
      }
    }

    return {
      hasData,
      profileMigrated,
      coursesMigrated,
      progressMigrated,
      bookmarksMigrated
    };
  }
}

// Instância global do serviço de migração
export const migrationService = new MigrationService();

// Hook para usar o serviço de migração
export const useMigration = () => {
  return {
    hasDataToMigrate: migrationService.hasDataToMigrate.bind(migrationService),
    migrateAll: migrationService.migrateAll.bind(migrationService),
    getMigrationStatus: migrationService.getMigrationStatus.bind(migrationService)
  };
};