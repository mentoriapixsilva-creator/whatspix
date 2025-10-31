import { Module } from '../types/courseTypes';
import { mockClasses } from '../data/mockData';
import { coursesService, modulesService, lessonsService } from './supabaseService';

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

// Versão simplificada para carregar cursos (sem loops infinitos)
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  try {
    // Tentar carregar cursos publicados do Supabase
    const supabaseCourses = await coursesService.getPublishedCourses();
    console.log('Dados recebidos do Supabase:', supabaseCourses); // Log para verificar a resposta
    
    if (supabaseCourses.length > 0) {
      const sharedCourses: SharedCourse[] = [];
      for (const course of supabaseCourses) {
        // Buscar módulos do curso
        const modules = await modulesService.getCourseModules(course.id);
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
    
        sharedCourses.push({
          id: course.id,
          title: course.title,
          description: course.description,
          instructor: course.instructor,
          duration: course.duration,
          level: course.level,
          thumbnail: course.thumbnail || '',
          students: course.students,
          rating: course.rating,
          price: course.price,
          published: course.published,
          createdAt: course.created_at,
          modules: courseModules
        });
      }
      console.log('Cursos do Supabase carregados com sucesso');
      return sharedCourses;
    }
    
    // Se não houver cursos publicados no Supabase, retornar um array vazio
    console.warn('Nenhum curso publicado encontrado no Supabase. Retornando array vazio.');
    return [];
    
  } catch (error) {
    console.error('Erro ao carregar cursos do Supabase:', error);
    // Em caso de erro, retornar um array vazio
    return [];
  }
};

// ... existing code ...