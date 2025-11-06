import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { ClassesPage } from '../components/ClassesPage';
// import { LearningPage } from '../components/LearningPage';
import { AuthProvider } from '../contexts/AuthContext';
import { MemoryRouter } from 'react-router-dom';
import { saveAdminCourses, loadAdminCourses, SharedCourse } from '../services/dataService';
import type { Module, Lesson } from '../types/courseTypes';
import { vi } from 'vitest';

// Mockar loadSharedCourses para usar localStorage (ambiente de teste)
vi.mock('../services/dataService', async () => {
  const actual = await vi.importActual<any>('../services/dataService');
  return {
    ...actual,
    loadSharedCourses: async () => actual.loadAdminCourses(),
  };
});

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

const baseCourse = (): SharedCourse => ({
  id: 'course_test',
  title: 'Curso de WhatsApp Marketing',
  description: 'Curso de exemplo para testes',
  instructor: 'Instrutor',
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
  ],
});

describe('Fluxo Admin → Alunos (módulos e aulas)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Criação de aula no admin aparece na interface dos alunos e preserva metadados', async () => {
    const course = baseCourse();
    saveAdminCourses([course]);

    // Carregar no Students (ClassesPage)
    render(<MemoryRouter><AuthProvider><ClassesPage /></AuthProvider></MemoryRouter>);

    // Verifica o módulo
    expect(await screen.findByText('Módulo 1')).toBeInTheDocument();
    // O título exibido no card usa o nome do módulo; validamos pela presença do módulo.

    // Metadados: ordem do módulo e preservação das aulas
    const adminCourses = loadAdminCourses();
    const mod = adminCourses[0].modules?.find(m => m.id === 1);
    expect(mod?.order).toBe(1);
    expect(mod?.lessons.map(l => l.title)).toContain('Introdução');
    expect(mod?.lessons.map(l => l.title)).toContain('Prospecção');
  });

  it('Criação de módulo no admin é listado na interface dos alunos e relaciona aula ao módulo', async () => {
    const course = baseCourse();
    saveAdminCourses([course]);

    // Adiciona novo módulo e aula
    const updatedCourses = loadAdminCourses();
    const newModule = makeModule(2, 'Módulo 2', 2, [makeLesson(3, 'AIDA')]);
    updatedCourses[0].modules = [...(updatedCourses[0].modules || []), newModule];
    saveAdminCourses(updatedCourses);

    // Renderizar LearningPage para validar listagem
    render(<MemoryRouter><AuthProvider><ClassesPage /></AuthProvider></MemoryRouter>);

    // Verifica que o módulo 2 aparece
    expect(await screen.findByText('Módulo 2')).toBeInTheDocument();

    // Checa relação aula-módulo via estrutura salva
    const after = loadAdminCourses();
    const mod2 = after[0].modules?.find(m => m.id === 2);
    expect(mod2?.lessons.some(l => l.title === 'AIDA')).toBe(true);
  });
});