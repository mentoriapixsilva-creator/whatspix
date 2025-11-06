import { Module } from '../types/courseTypes';
import { loadAdminCourses, SharedCourse } from './dataService';

// Versão simplificada para carregar cursos
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  try {
    const courses = loadAdminCourses();
    return courses.filter(course => course.published);
  } catch (error) {
    console.error('Erro ao carregar cursos:', error);
    return [];
  }
};

// Exportar outras funções se necessário
export { saveAdminCourses, loadAdminCourses, addAdminCourse, updateAdminCourse, deleteAdminCourse } from './dataService';