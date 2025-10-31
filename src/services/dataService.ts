import { Module } from '../types/courseTypes';
import { coursesService, modulesService, lessonsService } from './supabaseService';
import { ensureUTF8, fixPortugueseChars, sanitizeForDatabase } from '../utils/supabaseTest';

const ADMIN_COURSES_KEY = 'whatspix_admin_courses';
const SHARED_COURSES_KEY = 'whatspix_shared_courses';

export interface SharedCourse {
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
  createdAt: string;
  modules?: Module[];
}

// Função para converter dados do Supabase para o formato SharedCourse
const convertSupabaseCourseToShared = async (supabaseCourse: any): Promise<SharedCourse> => {
  // Buscar módulos do curso
  const modules = await modulesService.getCourseModules(supabaseCourse.id);
  const courseModules: Module[] = [];

  for (const module of modules) {
    // Buscar aulas do módulo
    const lessons = await lessonsService.getModuleLessons(module.id);
    
    courseModules.push({
      id: parseInt(module.id.slice(-8), 16), // Converter UUID para número
      name: module.name,
      title: module.title,
      description: module.description,
      image: module.image,
      order: module.order_index,
      lessons: lessons.map(lesson => ({
        id: parseInt(lesson.id.slice(-8), 16), // Converter UUID para número
        title: lesson.title,
        videoUrl: lesson.video_url,
        duration: lesson.duration,
        materials: [], // Por enquanto vazio, pode ser implementado depois
        published: lesson.published
      }))
    });
  }

  return {
    id: supabaseCourse.id,
    title: supabaseCourse.title,
    description: supabaseCourse.description,
    instructor: supabaseCourse.instructor,
    duration: supabaseCourse.duration,
    level: supabaseCourse.level,
    thumbnail: supabaseCourse.thumbnail || '',
    students: supabaseCourse.students,
    rating: supabaseCourse.rating,
    price: supabaseCourse.price,
    published: supabaseCourse.published,
    createdAt: supabaseCourse.created_at,
    modules: courseModules
  };
};

// Salvar cursos do admin (agora usa Supabase)
export const saveAdminCourses = async (courses: SharedCourse[]) => {
  console.log('💾 Salvando cursos no Supabase:', courses.length, 'cursos');
  try {
    // Para cada curso, verificar se existe no Supabase. Se sim, atualizar; se não, criar.
    for (const course of courses) {
      try {
        // Sanitizar dados do curso para garantir UTF-8
        const sanitizedCourse = sanitizeForDatabase(course);
        
        // Corrigir caracteres especiais em português
        if (sanitizedCourse.title) {
          sanitizedCourse.title = fixPortugueseChars(ensureUTF8(sanitizedCourse.title));
        }
        if (sanitizedCourse.description) {
          sanitizedCourse.description = fixPortugueseChars(ensureUTF8(sanitizedCourse.description));
        }
        if (sanitizedCourse.instructor) {
          sanitizedCourse.instructor = fixPortugueseChars(ensureUTF8(sanitizedCourse.instructor));
        }
        
        // Como não temos getCourseById, vamos tentar atualizar diretamente
        // Se não existir, o update falhará e então criamos
        try {
          console.log('🔄 Tentando atualizar curso existente:', sanitizedCourse.title);
          await coursesService.updateCourse(sanitizedCourse.id, sanitizedCourse);
        } catch (updateError) {
          console.log('➕ Curso não existe, criando novo:', sanitizedCourse.title);
          await coursesService.createCourse(sanitizedCourse);
        }
      } catch (courseError) {
        console.error(`❌ Erro ao processar curso ${course.title}:`, courseError);
        // Continuar com outros cursos mesmo se um falhar
      }
    }
    
    console.log('✅ Todos os cursos processados, disparando evento coursesUpdated');
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  } catch (error) {
    console.error('❌ Erro geral ao salvar cursos no Supabase:', error);
    throw error; // Re-lançar o erro para ser tratado por quem chamou
  }
};

// Carregar cursos do admin (agora usa Supabase)
export const loadAdminCourses = async (): Promise<SharedCourse[]> => {
  console.log('📚 Carregando cursos do admin do Supabase...');
  try {
    const supabaseCourses = await coursesService.getAllCourses();
    console.log(`📋 Encontrados ${supabaseCourses.length} cursos no Supabase`);
    
    const sharedCourses: SharedCourse[] = [];
    for (const course of supabaseCourses) {
      try {
        // Sanitizar dados do curso para garantir UTF-8
        const sanitizedCourse = sanitizeForDatabase(course);
        
        // Corrigir caracteres especiais em português
        if (sanitizedCourse.title) {
          sanitizedCourse.title = fixPortugueseChars(ensureUTF8(sanitizedCourse.title));
        }
        if (sanitizedCourse.description) {
          sanitizedCourse.description = fixPortugueseChars(ensureUTF8(sanitizedCourse.description));
        }
        if (sanitizedCourse.instructor) {
          sanitizedCourse.instructor = fixPortugueseChars(ensureUTF8(sanitizedCourse.instructor));
        }
        
        const sharedCourse = await convertSupabaseCourseToShared(sanitizedCourse);
        sharedCourses.push(sharedCourse);
      } catch (convertError) {
        console.error(`❌ Erro ao converter curso ${course.title}:`, convertError);
        // Continuar com outros cursos
      }
    }
    
    console.log(`✅ ${sharedCourses.length} cursos convertidos com sucesso`);
    return sharedCourses;
    
  } catch (error) {
    console.error('❌ Erro ao carregar cursos do Supabase:', error);
    return []; // Retornar array vazio em caso de erro
  }
};

// Carregar cursos compartilhados para a dashboard (agora usa Supabase)
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  console.log('📚 Carregando cursos compartilhados do Supabase...');
  try {
    // Tentar carregar cursos publicados do Supabase com timeout
    const coursesPromise = coursesService.getPublishedCourses();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout ao carregar cursos publicados')), 10000)
    );
    
    const supabaseCourses = await Promise.race([coursesPromise, timeoutPromise]) as any[];
    console.log(`📋 Encontrados ${supabaseCourses.length} cursos publicados`);
    
    const sharedCourses: SharedCourse[] = [];
    for (const course of supabaseCourses) {
      try {
        // Sanitizar dados do curso para garantir UTF-8
        const sanitizedCourse = sanitizeForDatabase(course);
        
        // Corrigir caracteres especiais em português
        if (sanitizedCourse.title) {
          sanitizedCourse.title = fixPortugueseChars(ensureUTF8(sanitizedCourse.title));
        }
        if (sanitizedCourse.description) {
          sanitizedCourse.description = fixPortugueseChars(ensureUTF8(sanitizedCourse.description));
        }
        if (sanitizedCourse.instructor) {
          sanitizedCourse.instructor = fixPortugueseChars(ensureUTF8(sanitizedCourse.instructor));
        }
        
        const sharedCourse = await convertSupabaseCourseToShared(sanitizedCourse);
        sharedCourses.push(sharedCourse);
      } catch (convertError) {
        console.error(`❌ Erro ao converter curso compartilhado ${course.title}:`, convertError);
        // Continuar com outros cursos
      }
    }
    
    console.log(`✅ ${sharedCourses.length} cursos compartilhados carregados com sucesso`);
    return sharedCourses;
    
  } catch (error) {
    console.error('❌ Erro ao carregar cursos compartilhados do Supabase:', error);
    return []; // Retornar array vazio em caso de erro
  }
};

// Adicionar novo curso
export const addAdminCourse = async (course: Omit<SharedCourse, 'id' | 'createdAt'>) => {
  try {
    const newCourse: SharedCourse = {
      ...course,
      id: Date.now().toString(), // Supabase irá gerar um UUID, mas mantemos para compatibilidade
      createdAt: new Date().toISOString()
    };
    await coursesService.createCourse(newCourse);
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
    return newCourse;
  } catch (error) {
    console.error('Erro ao adicionar curso no Supabase:', error);
    throw error;
  }
};

// Atualizar curso existente
export const updateAdminCourse = async (id: string, updates: Partial<SharedCourse>) => {
  try {
    await coursesService.updateCourse(id, updates);
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  } catch (error) {
    console.error('Erro ao atualizar curso no Supabase:', error);
    throw error;
  }
};

// Excluir curso
export const deleteAdminCourse = async (id: string) => {
  try {
    await coursesService.deleteCourse(id);
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  } catch (error) {
    console.error('Erro ao excluir curso no Supabase:', error);
    throw error;
  }
};

// Converter módulos do admin para cursos da dashboard
export const convertModulesToCourses = (modules: Module[]): SharedCourse[] => {
  return modules.map(module => ({
    id: module.id.toString(),
    title: module.title,
    description: module.description || `Curso completo: ${module.name}`,
    instructor: 'Gil WhatsPix',
    duration: `${module.lessons.reduce((total, lesson) => {
      const [minutes = 0] = lesson.duration?.split(':').map(Number) || [0];
      return total + minutes;
    }, 0)} minutos`,
    level: 'Intermediário',
    thumbnail: `https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=600`,
    students: Math.floor(Math.random() * 500) + 100,
    rating: 4.5 + Math.random() * 0.5,
    price: 'R$ 297,00',
    published: module.lessons.some(lesson => lesson.published),
    createdAt: new Date().toISOString(),
    modules: [module]
  }));
};