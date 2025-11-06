import { Module } from '../types/courseTypes';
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
  return [];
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

