import { Module } from '../types/courseTypes';
import { loadAdminCourses } from './dataService';
import { coursesService, modulesService } from './supabaseService';
import { supabase } from '../lib/supabase';

const COURSE_KEY = 'whatspix_course_data';
const HISTORY_SIZE = 10;

export const saveCourseData = async (courseId: string, modules: Module[]) => {
  const courseData = {
    version: Date.now(),
    modules,
    lastUpdated: new Date().toISOString()
  };
  
  // Atualizar módulos no Supabase
  for (const module of modules) {
    if (module.id) {
      await modulesService.updateModule(module.id, {
        name: module.name,
        image: module.image,
        title: module.title,
        description: module.description,
        order: module.order,
        lessons: module.lessons
      });
    } else {
      await modulesService.createModule({
        course_id: courseId,
        name: module.name,
        image: module.image,
        title: module.title,
        description: module.description,
        order: module.order,
        lessons: module.lessons
      });
    }
  }
  
  // Atualizar timestamp do curso
  await coursesService.updateCourse(courseId, {
    last_updated: courseData.lastUpdated
  });
  
  // Salvar histórico no Supabase
  await supabase.from('course_history').insert([{
    course_id: courseId,
    timestamp: courseData.lastUpdated,
    data: courseData
  }]);
  
  window.dispatchEvent(new CustomEvent('courseDataUpdated'));
};

export const loadCourseData = async (courseId: string): Promise<Module[]> => {
  const { data: course } = await coursesService.getCourseById(courseId);
  if (course) {
    return await modulesService.getCourseModules(courseId);
  }
  
  // Fallback para cursos admin se não houver dados no Supabase
  const adminCourses = await loadAdminCourses();
  const targetCourse = adminCourses.find(c => c.id === courseId);
  
  if (targetCourse?.modules) {
    await saveCourseData(courseId, targetCourse.modules);
    return targetCourse.modules;
  }
  
  // Mock padrão se nenhum dado for encontrado
  const mockModules = [{
    id: 1,
    name: 'Fundamentos WhatsApp Marketing',
    image: '📱',
    title: 'Domine os Fundamentos',
    description: 'Aprenda desde o básico até estratégias avançadas',
    order: 1,
    lessons: [{
      id: 1,
      title: 'Introdução ao WhatsApp Business',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      duration: '10:00',
      materials: [],
      published: false
    }]
  }];
  
  await saveCourseData(courseId, mockModules);
  return mockModules;
};

export const getCourseHistory = async (courseId: string) => {
  const { data, error } = await supabase
    .from('course_history')
    .select('*')
    .eq('course_id', courseId)
    .order('timestamp', { ascending: false })
    .limit(HISTORY_SIZE);

  if (error) {
    console.error('Error fetching course history:', error);
    return [];
  }
  return data || [];
};

