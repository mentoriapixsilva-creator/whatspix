import { Module } from '../types/courseTypes';
import { loadAdminCourses, SharedCourse } from './dataService';

// Versão simplificada para carregar cursos
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  try {
    // Simular delay de rede
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Carregar cursos do localStorage
    const courses = loadAdminCourses();
    
    // Retornar apenas cursos publicados
    return courses.filter(course => course.published);
  } catch (error) {
    console.error('Erro ao carregar cursos:', error);
    return [];
  }
};

// Exportar outras funções se necessário
export { saveAdminCourses, loadAdminCourses, addAdminCourse, updateAdminCourse, deleteAdminCourse } from './dataService';