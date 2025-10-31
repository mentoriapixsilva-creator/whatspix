import { Module } from '../types/courseTypes';

// Chaves para o localStorage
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

// Dados mock para demonstração
const MOCK_COURSES: SharedCourse[] = [
  {
    id: '1',
    title: 'WhatsApp Business API - Do Básico ao Avançado',
    description: 'Aprenda a configurar e usar a API oficial do WhatsApp para automação de mensagens e atendimento ao cliente.',
    instructor: 'Gil WhatsPix',
    duration: '8 horas',
    level: 'Intermediário',
    thumbnail: 'https://images.unsplash.com/photo-1611224942175-c76e79df928?w=800&h=600&fit=crop',
    students: 234,
    rating: 4.8,
    price: 'R$ 297,00',
    published: true,
    createdAt: '2024-01-01T00:00:00Z',
    modules: [
      {
        id: 1,
        name: 'Módulo 1',
        image: '📱',
        title: 'Introdução à API',
        description: 'Conceitos básicos e configuração inicial',
        order: 1,
        lessons: [
          {
            id: 1,
            title: 'O que é WhatsApp Business API',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration: '15:00',
            materials: [],
            published: true
          },
          {
            id: 2,
            title: 'Configurando o ambiente',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration: '20:00',
            materials: [],
            published: true
          }
        ]
      },
      {
        id: 2,
        name: 'Módulo 2',
        image: '⚙️',
        title: 'Automação de Mensagens',
        description: 'Envio de mensagens automáticas e templates',
        order: 2,
        lessons: [
          {
            id: 3,
            title: 'Criando templates',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration: '25:00',
            materials: [],
            published: true
          }
        ]
      }
    ]
  },
  {
    id: '2',
    title: 'Copywriting para WhatsApp - Vendas que Convertem',
    description: 'Aprenda a escrever textos persuasivos que geram vendas através do WhatsApp.',
    instructor: 'Maria Silva',
    duration: '6 horas',
    level: 'Básico',
    thumbnail: 'https://images.unsplash.com/photo-14565130805-cae-2dd2a8488?w=800&h=600&fit=crop',
    students: 189,
    rating: 4.9,
    price: 'R$ 197,00',
    published: true,
    createdAt: '2024-01-02T00:00:00Z',
    modules: [
      {
        id: 3,
        name: 'Módulo 1',
        image: '✍️',
        title: 'Fundamentos do Copywriting',
        description: 'Princípios básicos de escrita persuasiva',
        order: 1,
        lessons: [
          {
            id: 4,
            title: 'A estrutura AIDA',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration: '18:00',
            materials: [],
            published: true
          }
        ]
      }
    ]
  },
  {
    id: '3',
    title: 'Funis de Vendas - Estratégias para WhatsApp',
    description: 'Técnicas avançadas para aumentar suas vendas usando o WhatsApp.',
    instructor: 'João Santos',
    duration: '10 horas',
    level: 'Avançado',
    thumbnail: 'https://images.unsplash.com/photo-1460925859171-570e24eac27?w=800&h=600&fit=crop',
    students: 156,
    rating: 4.7,
    price: 'R$ 397,00',
    published: true,
    createdAt: '2024-01-03T00:00:00Z',
    modules: [
      {
        id: 4,
        name: 'Módulo 1',
        image: '💰',
        title: 'Estratégias de Prospecção',
        description: 'Como identificar e abordar clientes potenciais',
        order: 1,
        lessons: [
          {
            id: 5,
            title: 'Qualificando seu cliente ideal',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration: '22:00',
            materials: [],
            published: true
          }
        ]
      }
    ]
  }
];

// Salvar cursos no localStorage
export const saveAdminCourses = (courses: SharedCourse[]) => {
  try {
    localStorage.setItem(ADMIN_COURSES_KEY, JSON.stringify(courses));
    // Disparar evento para notificar outros componentes
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  } catch (error) {
    console.error('Erro ao salvar cursos:', error);
  }
};

// Carregar cursos do localStorage
export const loadAdminCourses = (): SharedCourse[] => {
  try {
    const data = localStorage.getItem(ADMIN_COURSES_KEY);
    return data ? JSON.parse(data) : MOCK_COURSES;
  } catch (error) {
    console.error('Erro ao carregar cursos:', error);
    return MOCK_COURSES;
  }
};

// Carregar cursos compartilhados (para a dashboard)
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const courses = loadAdminCourses();
      resolve(courses.filter(course => course.published));
    }, 500); // Simular delay de rede
  });
};

// Adicionar novo curso
export const addAdminCourse = (course: Omit<SharedCourse, 'id' | 'createdAt'>): SharedCourse => {
  const newCourse: SharedCourse = {
    ...course,
    id: Date.now().toString(),
    createdAt: new Date().toISOString()
  };
  
  const courses = loadAdminCourses();
  const updatedCourses = [...courses, newCourse];
  saveAdminCourses(updatedCourses);
  
  return newCourse;
};

// Atualizar curso existente
export const updateAdminCourse = (id: string, updates: Partial<SharedCourse>): SharedCourse | null => {
  const courses = loadAdminCourses();
  const courseIndex = courses.findIndex(c => c.id === id);
  
  if (courseIndex === -1) {
    return null;
  }
  
  const updatedCourse = { ...courses[courseIndex], ...updates };
  courses[courseIndex] = updatedCourse;
  saveAdminCourses(courses);
  
  return updatedCourse;
};

// Remover curso
export const deleteAdminCourse = (id: string): boolean => {
  const courses = loadAdminCourses();
  const filteredCourses = courses.filter(c => c.id !== id);
  saveAdminCourses(filteredCourses);
  
  return true;
};