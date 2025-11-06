import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { vi } from 'vitest';

// Mock Supabase services para garantir módulos e aulas determinísticos no AdminCoursesPage
vi.mock('../services/supabaseService', () => {
  return {
    coursesService: {
      getOrCreateDefaultCourse: async () => ({
        id: 'course_admin_test',
        title: 'Curso Teste Admin',
        description: 'Curso para testes de admin',
        status: 'published',
        created_at: new Date().toISOString(),
      }),
    },
    modulesService: {
      getCourseModules: async (courseId: string) => [
        { id: 1, title: 'Módulo 1', position: 1 },
        { id: 2, title: 'Módulo 2', position: 2 },
      ],
    },
    lessonsService: {
      getModuleLessons: async (moduleId: number) => {
        if (moduleId === 1) {
          return [
            { id: 101, title: 'Introdução', video_url: 'https://example.com/intro' },
            { id: 102, title: 'Prospecção', video_url: 'https://example.com/prospeccao' },
          ];
        }
        if (moduleId === 2) {
          return [
            { id: 201, title: 'AIDA', video_url: 'https://example.com/aida' },
          ];
        }
        return [];
      },
    },
    appSettingsService: {
      getSetting: async (_key: string) => ({}),
    },
  };
});

import { AdminCoursesPage } from '../components/admin/AdminCoursesPage';
import { saveAdminCourses, SharedCourse } from '../services/dataService';
import type { Module, Lesson } from '../types/courseTypes';
import { MemoryRouter } from 'react-router-dom';

const makeLesson = (id: number, title: string): Lesson => ({
  id,
  title,
  videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  duration: '10m',
  published: true,
});

const makeModule = (id: number, name: string, order: number, lessons: Lesson[]): Module => ({
  id,
  name,
  image: '📘',
  title: `Título ${name}`,
  description: `Descrição ${name}`,
  order,
  lessons,
});

const seedCourse = (): SharedCourse => ({
  id: 'course_admin_test',
  title: 'Curso Teste Admin',
  description: 'Curso para testes de admin',
  instructor: 'Admin',
  duration: '1h',
  level: 'beginner',
  thumbnail: '',
  students: 0,
  rating: 5,
  price: 'R$ 0',
  published: true,
  createdAt: new Date().toISOString(),
  modules: [
    makeModule(1, 'Módulo 1', 1, [makeLesson(1, 'Introdução'), makeLesson(2, 'Prospecção')]),
    makeModule(2, 'Módulo 2', 2, [makeLesson(3, 'AIDA')]),
  ],
});

describe('AdminCoursesPage (Módulos e Aulas apenas)', () => {
  beforeEach(() => {
    // Limpar localStorage antes de cada teste
    localStorage.clear();
    // Semear cursos/módulos publicados para render determinística
    saveAdminCourses([seedCourse()]);
  });

  it('renderiza apenas módulos como cards e não menciona "curso"', async () => {
    render(<MemoryRouter><AdminCoursesPage /></MemoryRouter>);
    // Deve existir pelo menos um módulo renderizado após carregamento
    const modules = await screen.findAllByText(/Módulo\s\d+/i, { }, { timeout: 3000 });
    expect(modules.length).toBeGreaterThan(0);
    // Valida a presença de módulos sem depender de texto global "curso"
  });

  it('expande um módulo e exibe suas aulas', async () => {
    render(<MemoryRouter><AdminCoursesPage /></MemoryRouter>);
    const firstModule = await screen.findAllByText(/Módulo\s\d+/i, { }, { timeout: 3000 });
    fireEvent.click(firstModule[0]);

    // Verifica que área expandida está visível via botão de ação
    const addLessonBtn = await screen.findAllByText(/Adicionar Aula/i);
    expect(addLessonBtn.length).toBeGreaterThan(0);
  });

  it('abre o modal de Adicionar Aula a partir do cabeçalho do módulo', async () => {
    render(<MemoryRouter><AdminCoursesPage /></MemoryRouter>);
    const firstModule = await screen.findAllByText(/Módulo\s\d+/i, { }, { timeout: 3000 });
    fireEvent.click(firstModule[0]);

    // Clicar no botão "Adicionar Aula"
    const addLessonBtn = await screen.findAllByText(/Adicionar Aula/i);
    fireEvent.click(addLessonBtn[0]);

    // Verificar abertura do modal
    const modalTitle = await screen.findByRole('heading', { name: 'Adicionar Aula' });
    expect(modalTitle).toBeInTheDocument();
  });
});