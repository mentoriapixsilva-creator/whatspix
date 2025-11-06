import { Module } from '../types/courseTypes';
import { coursesService, modulesService, lessonsService, appSettingsService } from './supabaseService';
import { storageService } from './storageService';
import { supabase } from '../lib/supabase';
import { getCache, setCache, isFresh } from '../utils/cache';

// Chaves para o localStorage
const ADMIN_COURSES_KEY = 'whatspix_admin_courses';
const SHARED_COURSES_KEY = 'whatspix_shared_courses';
const SHARED_COURSES_CACHE_KEY = 'whatspix_shared_courses_cache_v1';
const SHARED_COURSES_TTL_MS = 5 * 60 * 1000; // 5 minutos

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

// Removido: dados mock (preparação para produção)

// Utilitário simples para slug
const toSlug = (text: string) =>
  (text || '')
    .toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `curso-${Date.now()}`;

// Salvar cursos (compat: mantém localStorage para testes, sincroniza Supabase em segundo plano)
export const saveAdminCourses = (courses: SharedCourse[]) => {
  try {
    // Compatibilidade com testes: persistir localmente
    localStorage.setItem(ADMIN_COURSES_KEY, JSON.stringify(courses));
    // Sincronizar no Supabase (melhor esforço, não bloqueante)
    (async () => {
      try {
        for (const c of courses) {
          const patch: Record<string, any> = {
            title: c.title,
            description: c.description,
            thumbnail_url: c.thumbnail || null,
            status: c.published ? 'published' : 'draft',
          };
          try {
            await coursesService.updateCourse(c.id, patch);
          } catch (updErr) {
            // Se o curso não existir, criar
            const slug = toSlug(c.title);
            await coursesService.createCourse({
              title: c.title,
              slug,
              description: c.description,
              thumbnail_url: c.thumbnail || undefined,
              status: c.published ? 'published' : 'draft',
            });
          }
        }
      } catch (err) {
        console.warn('Falha ao sincronizar cursos no Supabase:', err);
      }
    })();
    // Notificar UI
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  } catch (error) {
    console.error('Erro ao salvar cursos:', error);
  }
};

// Carregar cursos do localStorage
export const loadAdminCourses = (): SharedCourse[] => {
  // Compatibilidade com testes: ler do localStorage
  try {
    const data = localStorage.getItem(ADMIN_COURSES_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Erro ao carregar cursos (local):', error);
    return [];
  }
};

// Carregar cursos compartilhados (para a dashboard)
export const loadSharedCourses = async (): Promise<SharedCourse[]> => {
  try {
    // Cache rápido para alunos (SWR): retorna cache fresco imediatamente e revalida em segundo plano
    let cached = getCache<SharedCourse[]>(SHARED_COURSES_CACHE_KEY);
    // Determinar se usuário é admin (admin não usa cache para permitir migrações)
    const isAdmin = await (async () => {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (!user) return false;
        const email = (user.email || '').toLowerCase();
        const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'mentoriapixsilva@gmail.com').toLowerCase();
        if (email === adminEmail) return true;
        const { data: roles } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);
        return !!roles?.some((r: any) => r.role === 'admin');
      } catch {
        return false;
      }
    })();

    if (!isAdmin && isFresh(cached, SHARED_COURSES_TTL_MS)) {
      // Revalidar em segundo plano para manter dados atualizados
      (async () => {
        try {
          const fresh = await loadSharedCoursesInternal(isAdmin);
          setCache(SHARED_COURSES_CACHE_KEY, fresh, 'v1');
          window.dispatchEvent(new CustomEvent('coursesUpdated'));
        } catch {}
      })();
      return cached!.data;
    }

    // Sem cache fresco ou admin: busca completa
    const fresh = await loadSharedCoursesInternal(isAdmin);
    setCache(SHARED_COURSES_CACHE_KEY, fresh, 'v1');
    return fresh;
  } catch (error) {
    console.error('Erro ao carregar cursos do Supabase:', error);
    return [];
  }
};

// Implementação interna com otimizações de consultas (módulos + aulas em lote)
const loadSharedCoursesInternal = async (isAdmin: boolean): Promise<SharedCourse[]> => {
  try {
    // Buscar todos os cursos e incluir publicados + curso interno "conteudo"
    const { data, error } = await coursesService.getAll();
    if (error) throw error;
    const baseCourses = (data || []).filter((course: any) => course.status === 'published' || course.slug === 'conteudo');
    const result: SharedCourse[] = [];

    for (const course of baseCourses) {
      // Carregar módulos do curso
      const supaModules = await modulesService.getCourseModules(course.id);
      // Diagnóstico: verificar image_url retornado para cada módulo
      try {
        console.debug('[loadSharedCourses] módulos do curso', course.id, supaModules.map((m: any) => ({ id: m.id, title: m.title, image_url: m.image_url })));
      } catch {}
      // Carrega mapa de imagens de módulos: prioriza modules.image_url (acessível a alunos)
      // e fallback para app_settings.module_images (apenas leitura; se admin, migra para coluna)
      const imageMap: Record<string, string> = {};
      // Tenta obter mapa de imagens uma única vez (se autorizado)
      let moduleImagesSettings: Record<string, string> = {};
      try {
        moduleImagesSettings = (await appSettingsService.getSetting<Record<string, string>>('module_images')) || {};
      } catch {
        moduleImagesSettings = {};
      }
      for (const m of supaModules) {
        const fromColumn = (m as any).image_url as string | undefined;
        if (fromColumn && typeof fromColumn === 'string' && fromColumn.trim()) {
          imageMap[m.id] = fromColumn;
        } else {
          const fromSettings = moduleImagesSettings?.[m.id];
          if (fromSettings && typeof fromSettings === 'string' && fromSettings.trim()) {
            imageMap[m.id] = fromSettings;
            if (isAdmin) {
              try {
                await modulesService.updateModule(m.id, { image_url: fromSettings });
              } catch {}
            }
          }
        }
      }
      try {
        console.debug('[loadSharedCourses] imageMap inicial', imageMap);
      } catch {}
      const uiModules: Module[] = [] as any;

      // Buscar aulas de todos os módulos de uma vez
      const moduleIds = supaModules.map((m: any) => String(m.id));
      const allLessons = await lessonsService.getLessonsByModuleIds(moduleIds);
      const lessonsByModule: Record<string, any[]> = {};
      for (const l of allLessons || []) {
        const mid = String((l as any).module_id);
        if (!lessonsByModule[mid]) lessonsByModule[mid] = [];
        lessonsByModule[mid].push(l);
      }
      // Carregar mapa de materiais por link uma única vez
      const linkMaterialsMap = (await appSettingsService.getSetting<Record<string, Array<{ name: string; url: string }>>>('lesson_material_links')) || {};

      for (const m of supaModules) {
        const moduleLessons = lessonsByModule[String(m.id)] || [];
        const uiLessons = [] as any[];
        // Carrega mapa de materiais por link salvos em app_settings
        for (const l of (moduleLessons || [])) {
          const v = l.video_url || '';
          let embedHtml: string | undefined = undefined;
          let videoUrl = v || '';
          if (typeof v === 'string' && v.startsWith('EMBED::')) {
            const encoded = v.replace('EMBED::', '');
            try {
              embedHtml = decodeURIComponent(escape(atob(encoded)));
            } catch (e) {
              embedHtml = atob(encoded);
            }
            videoUrl = '';
          }
          // Listar materiais da aula: prioriza lessons.materials_path (JSON ou pasta), com fallback ao prefixo e aos links em app_settings
          let materials: Array<{ id: number; name: string; url: string }> = [];
          const supaLessonId = (l as any).id;
          const materialsPath = (l as any).materials_path as string | undefined;
          const randomId = () => Date.now() + Math.floor(Math.random() * 1000);
          const pushFileMaterials = async (files: any[]) => {
            for (const f of files || []) {
              const filePath = f?.name ? f.name : f?.path;
              if (!filePath) continue;
              try {
                const signed = await storageService.getSignedUrl('lesson-materials', filePath, 3600);
                materials.push({ id: randomId(), name: filePath, url: signed });
              } catch {}
            }
          };
          try {
            if (materialsPath && typeof materialsPath === 'string') {
              const trimmed = materialsPath.trim();
              // Se for JSON, tentar parsear e usar diretamente
              if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                try {
                  const parsed = JSON.parse(trimmed);
                  const arr = Array.isArray(parsed) ? parsed : Array.isArray((parsed as any)?.materials) ? (parsed as any).materials : [];
                  for (const m of arr) {
                    const name = (m?.name || m?.url || '').toString();
                    const url = (m?.url || '').toString();
                    if (url) materials.push({ id: randomId(), name, url });
                  }
                } catch (e) {
                  console.warn('materials_path JSON inválido para aula', supaLessonId, e);
                }
              } else {
                // Caso contrário, tratar como caminho/pasta dentro do bucket
                try {
                  const files = await storageService.listFiles('lesson-materials', trimmed);
                  await pushFileMaterials(files);
                } catch (e) {
                  console.warn('Falha ao listar materiais por caminho em materials_path', trimmed, e);
                }
              }
            }
            // Fallback: prefixo padrão por ID da aula
            if (materials.length === 0) {
              try {
                const files = await storageService.listFiles('lesson-materials', undefined, `lesson_${supaLessonId}_`);
                await pushFileMaterials(files);
              } catch (e) {
                console.warn('Falha ao carregar materiais por prefixo para a aula', supaLessonId, e);
              }
            }
          } catch (err) {
            console.warn('Falha ao carregar materiais da aula', l, err);
          }
          // Mescla materiais de link persistidos em app_settings
          const linkMats = (linkMaterialsMap[String((l as any).id)] || []).map((lm) => ({
            id: Date.now() + Math.floor(Math.random() * 1000),
            name: lm.name || lm.url,
            url: lm.url,
          }));
          materials = [...materials, ...linkMats];
          uiLessons.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            title: l.title,
            videoUrl,
            embedHtml,
            duration: l.duration_seconds ? String(l.duration_seconds) : undefined,
            materials,
            published: true,
            _supabaseId: l.id,
          } as any);
        }
        uiModules.push({
          id: Date.now() + Math.floor(Math.random() * 1000),
          name: m.title,
          image: imageMap[m.id] || (m as any).image_url || '',
          title: m.title,
          description: '',
          order: m.position ?? 1,
          lessons: uiLessons,
          _supabaseId: m.id,
        } as any);
      }

      result.push({
        id: course.id,
        title: course.title,
        description: course.description || '',
        instructor: 'Sistema',
        duration: '—',
        level: 'Básico',
        thumbnail: course.thumbnail_url || '',
        students: 0,
        rating: 0,
        price: 'R$ 0,00',
        published: course.status === 'published',
        createdAt: course.created_at,
        modules: uiModules,
      });
    }
    return result;
  } catch (error) {
    console.error('Erro ao carregar cursos do Supabase:', error);
    return [];
  }
};

// Adicionar novo curso
export const addAdminCourse = (course: Omit<SharedCourse, 'id' | 'createdAt'>): SharedCourse => {
  const newCourse: SharedCourse = {
    ...course,
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
  };

  // Persistência local para compatibilidade de testes
  const courses = loadAdminCourses();
  const updatedCourses = [...courses, newCourse];
  localStorage.setItem(ADMIN_COURSES_KEY, JSON.stringify(updatedCourses));
  window.dispatchEvent(new CustomEvent('coursesUpdated'));

  // Persistência no Supabase (melhor esforço, não bloqueante)
  (async () => {
    try {
      await coursesService.createCourse({
        title: newCourse.title,
        slug: toSlug(newCourse.title),
        description: newCourse.description,
        thumbnail_url: newCourse.thumbnail || undefined,
        status: newCourse.published ? 'published' : 'draft',
      });
    } catch (err) {
      console.warn('Falha ao criar curso no Supabase:', err);
    }
  })();

  return newCourse;
};

// Atualizar curso existente
export const updateAdminCourse = (id: string, updates: Partial<SharedCourse>): SharedCourse | null => {
  const courses = loadAdminCourses();
  const courseIndex = courses.findIndex(c => c.id === id);
  if (courseIndex === -1) {
    return null;
  }

  const updatedCourse = { ...courses[courseIndex], ...updates } as SharedCourse;
  // Atualiza local para compatibilidade de testes
  courses[courseIndex] = updatedCourse;
  localStorage.setItem(ADMIN_COURSES_KEY, JSON.stringify(courses));
  window.dispatchEvent(new CustomEvent('coursesUpdated'));

  // Atualiza no Supabase em segundo plano
  (async () => {
    try {
      await coursesService.updateCourse(id, {
        title: updates.title ?? updatedCourse.title,
        description: updates.description ?? updatedCourse.description,
        thumbnail_url: updates.thumbnail ?? updatedCourse.thumbnail ?? null,
        status: (updates.published ?? updatedCourse.published) ? 'published' : 'draft',
      });
    } catch (err) {
      console.warn('Falha ao atualizar curso no Supabase:', err);
    }
  })();

  return updatedCourse;
};

// Remover curso
export const deleteAdminCourse = (id: string): boolean => {
  const courses = loadAdminCourses();
  const filteredCourses = courses.filter(c => c.id !== id);
  localStorage.setItem(ADMIN_COURSES_KEY, JSON.stringify(filteredCourses));

  // Remoção no Supabase (melhor esforço)
  (async () => {
    try {
      await coursesService.deleteCourse(id);
    } catch (err) {
      console.warn('Falha ao remover curso no Supabase:', err);
    }
  })();

  window.dispatchEvent(new CustomEvent('coursesUpdated'));
  return true;
};