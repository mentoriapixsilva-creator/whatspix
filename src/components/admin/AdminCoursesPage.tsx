import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, Filter, X, ChevronDown, ChevronRight, Video, Upload } from 'lucide-react';
import ConfirmModal from '../ConfirmModal';
import { SharedCourse } from '../../services/dataService';
import { coursesService, modulesService, lessonsService, appSettingsService } from '../../services/supabaseService';
import { uploadModuleImage } from '../../services/storageService';
import type { Module, Lesson } from '../../types/courseTypes';

export const AdminCoursesPage = () => {
  // --- Helpers de sanitização para embeds ---
  const normalizeEmbedHtml = (raw: string): string => {
    let out = raw || '';
    // Corrige src com crases dentro de atributos e remove espaços extras
    out = out.replace(/src\s*=\s*"\s*`([^`]+)`\s*"/g, 'src="$1"');
    out = out.replace(/src\s*=\s*'\s*`([^`]+)`\s*'/g, "src='$1'");
    // Corrige template literal puro em atributos
    out = out.replace(/src\s*=\s*`([^`]+)`/g, 'src="$1"');
    return out;
  };

  const normalizeInlineScript = (code: string): string => {
    let c = code || '';
    // s.src=" `https://...` "  -> s.src="https://..."
    c = c.replace(/\.src\s*=\s*"\s*`([^`]+)`\s*"/g, '.src="$1"');
    c = c.replace(/\.src\s*=\s*'\s*`([^`]+)`\s*'/g, ".src='$1'");
    // s.src=`https://...` -> s.src="https://..."
    c = c.replace(/\.src\s*=\s*`([^`]+)`/g, '.src="$1"');
    return c;
  };

  const sanitizeEmbedForStorage = (html: string): string => {
    if (!html) return '';
    // Normaliza atributos e também scripts inline comuns em snippets
    let cleaned = normalizeEmbedHtml(html);
    cleaned = cleaned.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (_m, inner) => {
      const normalized = normalizeInlineScript(inner || '');
      return `<script>${normalized}</script>`;
    });
    return cleaned;
  };
  const [courses, setCourses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModuleModal, setShowCreateModuleModal] = useState(false);
  const [showEditModuleModal, setShowEditModuleModal] = useState(false);
  const [showCreateLessonModal, setShowCreateLessonModal] = useState(false);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());

  // Form states
  const [newModule, setNewModule] = useState({ name: '', image: '', description: '', order: 1 });
  const [editModule, setEditModule] = useState({ name: '', image: '', description: '' });
  const [formErrors, setFormErrors] = useState<{ name?: string; order?: string }>({});
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [editErrorMessage, setEditErrorMessage] = useState<string>('');
  const [newLesson, setNewLesson] = useState({ 
    title: '', 
    description: '', 
    videoUrl: '', 
    embedHtml: '',
    sourceType: 'link' as 'link' | 'embed',
    materials: [] as Array<{ id: number; name: string; url: string; type?: 'link' | 'file'; file?: File }>,
    published: false
  });
  const [selectedModuleIdForLesson, setSelectedModuleIdForLesson] = useState<number | null>(null);
  const [showEditLessonModal, setShowEditLessonModal] = useState(false);
  const [editLesson, setEditLesson] = useState({
    title: '',
    description: '',
    videoUrl: '',
    materials: [] as Array<{ id: number; name: string; url: string; type?: 'link' | 'file'; file?: File }>,
    published: false
  });
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });
  const [syncNotice, setSyncNotice] = useState<string>('');

  // Verifica se a URL de vídeo é válida (http/https/blob/data)
  const isValidVideoUrl = (url: string) => {
    if (!url || typeof url !== 'string') return false;
    const u = url.trim();
    return u.startsWith('http://') || u.startsWith('https://') || u.startsWith('blob:') || u.startsWith('data:');
  };

  // Dispara evento de atualização para outros componentes
  const notifyUpdate = () => {
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  };

  useEffect(() => {
    const onCoursesUpdated = () => {
      setSyncNotice('Alterações enviadas; sincronização com Supabase em segundo plano.');
      setTimeout(() => setSyncNotice(''), 3000);
    };
    window.addEventListener('coursesUpdated', onCoursesUpdated as EventListener);
    
    const load = async () => {
      try {
        // Busca/Cria curso padrão em produção (Supabase)
        const course = await coursesService.getOrCreateDefaultCourse();
        const supaModules = await modulesService.getCourseModules(course.id);
        // Carrega mapa de imagens salvas para módulos (persistência via app_settings)
        const imageMap = (await appSettingsService.getSetting<Record<string, string>>('module_images')) || {};
        // Carrega aulas por módulo
        const uiModules = [] as any[];
        for (const m of supaModules) {
          const lessons = await lessonsService.getModuleLessons(m.id);
          const uiLessons = (lessons || []).map((l) => ({
            id: Date.now() + Math.floor(Math.random()*1000),
            title: l.title,
            videoUrl: l.video_url || '',
            duration: l.duration_seconds ? String(l.duration_seconds) : undefined,
            materials: [],
            published: true,
            _supabaseId: l.id,
          }));
          uiModules.push({
            id: Date.now() + Math.floor(Math.random()*1000),
            name: m.title,
            image: imageMap[m.id] || (m as any).image_url || '📚',
            title: m.title,
            description: '',
            order: m.position ?? 1,
            lessons: uiLessons,
            _supabaseId: m.id,
          });
        }
        const defaultCourse: SharedCourse = {
          id: course.id,
          title: course.title,
          description: course.description || '',
          instructor: 'Sistema',
          duration: '0h',
          level: 'Básico',
          thumbnail: '',
          students: 0,
          rating: 0,
          price: 'R$ 0,00',
          published: course.status === 'published',
          createdAt: course.created_at,
          modules: uiModules as any,
        };
        setCourses([defaultCourse]);
      } catch (error) {
        console.error('Erro ao carregar dados (Supabase):', error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    load();

    return () => {
      window.removeEventListener('coursesUpdated', onCoursesUpdated as EventListener);
    };
  }, []);

  // Derivar lista de módulos com referência ao curso apenas para persistência
  const allModules = courses.flatMap((c) =>
    (c.modules || []).map((m) => ({ ...m, _courseId: c.id }))
  );

  const filteredModules = allModules.filter((module) =>
    module.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    module.lessons.some(l => l.title.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleCreateModule = async () => {
    const name = newModule.name.trim();
    const orderNum = Number(newModule.order);
    const errors: { name?: string; order?: string } = {};

    if (!name) errors.name = 'Nome não pode estar vazio';
    if (!orderNum || isNaN(orderNum) || orderNum <= 0) errors.order = 'Ordem deve ser um número positivo';

    const allModuleNames = courses.flatMap(c => c.modules || []).map(m => (m.name || '').trim().toLowerCase());
    if (allModuleNames.includes(name.toLowerCase())) errors.name = 'Nome do módulo já existe no sistema';

    if (errors.name || errors.order) { setFormErrors(errors); return; }

    // Inserir no Supabase
    const targetCourseId = courses[0]?.id;
    if (!targetCourseId) return;
    const created = await modulesService.createModule({ course_id: targetCourseId, title: name, position: orderNum });

    // Atualiza UI imediatamente com imagem atual (inclui data/blob)
    const initialImage = (newModule.image || '').trim() || '📚';
    const uiModule: Module & any = {
      id: Date.now(),
      name,
      image: initialImage,
      title: name,
      description: newModule.description,
      order: orderNum,
      lessons: [],
      _supabaseId: created.id,
    };
    const updatedCourses = courses.map(c =>
      c.id === targetCourseId ? { ...c, modules: [...(c.modules || []), uiModule] } : c
    );
    setCourses(updatedCourses);
    notifyUpdate();

    // Fecha modal e limpa formulário imediatamente (sem bloquear pela persistência)
    setShowCreateModuleModal(false);
    setNewModule({ name: '', image: '', description: '', order: 1 });
    setFormErrors({});
    setSuccessMessage('Módulo criado com sucesso!');
    setTimeout(() => setSuccessMessage(''), 3000);

    // Persistências e tentativa de upload em segundo plano (não bloqueante)
    (async () => {
      let finalImageUrl: string | undefined = (initialImage || '').trim() || undefined;
      try {
        if (finalImageUrl && (finalImageUrl.startsWith('data:image/') || finalImageUrl.startsWith('blob:'))) {
          const arr = finalImageUrl.split(',');
          const mimeMatch = arr[0]?.match(/:(.*?);/);
          const mime = mimeMatch ? mimeMatch[1] : 'image/png';
          const b64 = arr[1] || '';
          const bstr = b64 ? atob(b64) : '';
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) u8arr[n] = bstr.charCodeAt(n);
          const tempFile = new File([u8arr], `module_${created.id}.png`, { type: mime });
          const { publicUrl } = await uploadModuleImage(created.id, tempFile);
          if (publicUrl) {
            finalImageUrl = publicUrl;
            // Atualiza UI com URL pública quando disponível
            setCourses(prev => prev.map(c =>
              c.id === targetCourseId
                ? { ...c, modules: (c.modules || []).map(m => (m._supabaseId === created.id ? { ...m, image: publicUrl } : m)) }
                : c
            ));
          }
        }
      } catch (e) {
        console.warn('Falha ao processar data/blob URL para Storage; mantendo valor original.');
      }

      // Persistir imagem do módulo em app_settings (mapa por id do módulo)
      try {
        const imageMap = (await appSettingsService.getSetting<Record<string, string>>('module_images')) || {};
        const nextMap = { ...imageMap };
        if (finalImageUrl) {
          nextMap[created.id] = finalImageUrl;
        }
        await appSettingsService.setSetting('module_images', nextMap);
      } catch (e) {
        console.warn('Falha ao salvar imagem do módulo em app_settings:', e);
      }

      // Tenta salvar também em modules.image_url para acesso pelos alunos
      try {
        if (finalImageUrl) {
          console.log('[DEBUG] Salvando image_url no módulo:', created.id, finalImageUrl);
          await modulesService.updateModule(created.id, { image_url: finalImageUrl });
          console.log('[DEBUG] image_url salva com sucesso');
        }
      } catch (err) {
        console.warn('Não foi possível definir image_url no módulo; seguindo com app_settings.', err);
        console.error('[DEBUG] Erro detalhado ao salvar image_url:', err);
      }
    })();
  };

  const handleEditModule = async () => {
    if (!selectedModule || !editModule.name) return;

    // Persistir no Supabase
    const supaId = (selectedModule as any)._supabaseId as string | undefined;
    if (supaId) {
      try {
        await modulesService.updateModule(supaId, { title: editModule.name } as any);
        // Converter data/blob URL antes de persistir
        let finalEditImage: string | undefined = (editModule.image || '').trim() || undefined;
        try {
          if (finalEditImage && (finalEditImage.startsWith('data:image/') || finalEditImage.startsWith('blob:'))) {
            const arr = finalEditImage.split(',');
            const mimeMatch = arr[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'image/png';
            const bstr = arr[1] ? atob(arr[1]) : '';
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) u8arr[n] = bstr.charCodeAt(n);
            const tempFile = new File([u8arr], `module_${supaId}.png`, { type: mime });
            const { publicUrl } = await uploadModuleImage(supaId, tempFile);
            finalEditImage = publicUrl || finalEditImage;
          }
        } catch (err) {
          console.warn('Falha ao converter imagem de edição; mantendo original.');
        }

        // Atualiza imagem persistida do módulo (app_settings)
        const imageMap = (await appSettingsService.getSetting<Record<string, string>>('module_images')) || {};
        const nextMap = { ...imageMap };
        if (finalEditImage) {
          nextMap[supaId] = finalEditImage;
        } else {
          // Se vazio, remove para voltar ao padrão
          delete nextMap[supaId];
        }
        await appSettingsService.setSetting('module_images', nextMap);
        // Tenta atualizar coluna modules.image_url para alunos verem a imagem
        try {
          console.log('[DEBUG] Atualizando image_url no módulo:', supaId, finalEditImage);
          await modulesService.updateModule(supaId, { image_url: (finalEditImage || '').trim() || null });
          console.log('[DEBUG] image_url atualizada com sucesso');
        } catch (err) {
          console.warn('Coluna image_url ausente ou sem permissão; mantendo app_settings.', err);
          console.error('[DEBUG] Erro detalhado ao atualizar image_url:', err);
        }

        setEditErrorMessage('');
        setSuccessMessage('Módulo atualizado com sucesso!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (e) {
        console.error('Erro ao atualizar módulo no Supabase:', e);
        const msg = (e && e.message ? String(e.message).toLowerCase() : '');
        const friendly = msg.includes('permission') || msg.includes('rls')
          ? 'Sem permissão para salvar no Supabase. Faça login como admin.'
          : 'Falha ao salvar alterações no Supabase.';
        setEditErrorMessage(friendly);
      }
    }

    const updatedModule: Module = {
      ...selectedModule,
      name: editModule.name,
      image: editModule.image || selectedModule.image,
      title: editModule.name,
      description: editModule.description
    };

    const updatedCourses = courses.map(c => ({
      ...c,
      modules: (c.modules || []).map(m => (m.id === selectedModule.id ? updatedModule : m))
    }));
    setCourses(updatedCourses);
    notifyUpdate();

    setShowEditModuleModal(false);
    setEditModule({ name: '', image: '', description: '' });
    setSelectedModule(null);
    setEditErrorMessage('');
  };

  const handleCreateLesson = async () => {
    if (!newLesson.title) return;
    const encodeEmbed = (html: string) => {
      const sanitized = sanitizeEmbedForStorage(html);
      try {
        const b64 = btoa(unescape(encodeURIComponent(sanitized)));
        return `EMBED::${b64}`;
      } catch (e) {
        return `EMBED::${btoa(sanitized)}`;
      }
    };

    const targetModuleId = selectedModule?.id ?? selectedModuleIdForLesson;
    if (targetModuleId == null) {
      setConfirmState({
        open: true,
        title: 'Selecionar Módulo',
        message: 'Selecione um módulo para adicionar a aula.',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
      return;
    }

    // Buscar módulo alvo para obter o id Supabase
    const targetCourseId = courses[0]?.id;
    if (!targetCourseId) return;
    const moduleSupaId = (courses[0]?.modules || []).find(m => m.id === targetModuleId)?.['_supabaseId'] as string | undefined;
    if (!moduleSupaId) {
      setConfirmState({
        open: true,
        title: 'Módulo não encontrado',
        message: 'Erro: módulo não encontrado no Supabase.',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
      return;
    }
    // Determinar o payload: link YouTube ou embed HTML (armazenado com prefixo)
    const videoPayload = newLesson.sourceType === 'embed'
      ? encodeEmbed(newLesson.embedHtml || '')
      : (newLesson.videoUrl || '');
    const created = await lessonsService.createLesson({ module_id: moduleSupaId, title: newLesson.title, video_url: videoPayload });

    // Processar somente materiais de link
    let processedMaterials: Array<{ id: number; name: string; url: string }> = [];
    try {
      processedMaterials = (newLesson.materials || [])
        .filter((m) => m.url)
        .map((m) => ({ id: Date.now() + Math.floor(Math.random() * 1000), name: m.name || m.url!, url: m.url! }));

      // Persistir materiais de link no app_settings para serem carregados pelos alunos
      try {
        const existing = (await appSettingsService.getSetting<Record<string, Array<{ name: string; url: string }>>>('lesson_material_links')) || {};
        const linkMaterials = (newLesson.materials || [])
          .filter((m) => m.url)
          .map((m) => ({ name: m.name || m.url!, url: m.url! }));
        const next = { ...existing, [String(created.id)]: linkMaterials };
        await appSettingsService.setSetting('lesson_material_links', next);
      } catch (e) {
        console.warn('Falha ao salvar materiais de link em app_settings:', e);
      }
    } catch (e) {
      console.warn('Falha ao processar materiais da aula criada:', e);
    }

    const lesson: Lesson & any = {
      id: Date.now(),
      title: newLesson.title,
      videoUrl: newLesson.sourceType === 'embed' ? '' : newLesson.videoUrl,
      embedHtml: newLesson.sourceType === 'embed' ? sanitizeEmbedForStorage(newLesson.embedHtml || '') : undefined,
      duration: (newLesson as any).duration,
      materials: processedMaterials,
      published: true,
      _supabaseId: created.id,
    };

    const updatedCourses = courses.map(c => ({
      ...c,
      modules: (c.modules || []).map(m => (m.id === targetModuleId ? { ...m, lessons: [...m.lessons, lesson] } : m))
    }));
    setCourses(updatedCourses);
    notifyUpdate();

    // Feedback visual: publicação sempre por padrão
    setSuccessMessage('Aula criada e publicada com sucesso!');

    setShowCreateLessonModal(false);
    setNewLesson({ title: '', description: '', videoUrl: '', embedHtml: '', sourceType: 'link', materials: [], published: false });
    setSelectedModule(null);
    setSelectedModuleIdForLesson(null);
  };

  // Removido: handleAddLesson (somente Supabase em produção)

  const performDeleteModule = async (courseId: string, moduleId: number) => {
    const updatedCourse = courses.find(c => c.id === courseId);
    if (!updatedCourse) return;
    const supaId = (updatedCourse.modules || []).find(m => m.id === moduleId)?.['_supabaseId'] as string | undefined;
    if (supaId) {
      try { await modulesService.deleteModule(supaId); } catch (e) { console.error('Erro ao excluir módulo no Supabase:', e); }
      // Remove imagem persistida para este módulo
      try {
        const imageMap = (await appSettingsService.getSetting<Record<string, string>>('module_images')) || {};
        if (imageMap[supaId]) {
          const nextMap = { ...imageMap };
          delete nextMap[supaId];
          await appSettingsService.setSetting('module_images', nextMap);
        }
      } catch (e) {
        console.warn('Falha ao limpar imagem de módulo em app_settings:', e);
      }
    }

    const updatedModules = updatedCourse.modules?.filter(m => m.id !== moduleId) || [];
    const courseWithUpdatedModules = { ...updatedCourse, modules: updatedModules };

    const updatedCourses = courses.map(c => c.id === courseId ? courseWithUpdatedModules : c);
    setCourses(updatedCourses);
    notifyUpdate();
  };

  const handleDeleteModule = (courseId: string, moduleId: number) => {
    setConfirmState({
      open: true,
      title: 'Excluir Módulo',
      message: 'Tem certeza que deseja excluir este módulo e todas as suas aulas?',
      onConfirm: async () => {
        setConfirmState({ ...confirmState, open: false });
        await performDeleteModule(courseId, moduleId);
      }
    });
  };

  const performDeleteLesson = async (courseId: string, moduleId: number, lessonId: number) => {
    const updatedCourse = courses.find(c => c.id === courseId);
    if (!updatedCourse) return;
    const supaLessonId = (updatedCourse.modules || [])
      .find(m => m.id === moduleId)?.lessons
      .find(l => l.id === lessonId)?.['_supabaseId'] as string | undefined;
    if (supaLessonId) {
      try { await lessonsService.deleteLesson(supaLessonId); } catch (e) { console.error('Erro ao excluir aula no Supabase:', e); }
    }

    const updatedModules = updatedCourse.modules?.map(module => {
      if (module.id === moduleId) {
        return {
          ...module,
          lessons: module.lessons.filter(l => l.id !== lessonId)
        };
      }
      return module;
    }) || [];

    const courseWithUpdatedModules = { ...updatedCourse, modules: updatedModules };

    const updatedCourses = courses.map(c => c.id === courseId ? courseWithUpdatedModules : c);
    setCourses(updatedCourses);
    notifyUpdate();
  };

  const handleDeleteLesson = (courseId: string, moduleId: number, lessonId: number) => {
    setConfirmState({
      open: true,
      title: 'Excluir Aula',
      message: 'Tem certeza que deseja excluir esta aula?',
      onConfirm: async () => {
        setConfirmState({ ...confirmState, open: false });
        await performDeleteLesson(courseId, moduleId, lessonId);
      }
    });
  };

  const toggleModule = (moduleId: number) => {
    const next = new Set(expandedModules);
    if (next.has(moduleId)) next.delete(moduleId); else next.add(moduleId);
    setExpandedModules(next);
  };

  const openEditModuleModal = (module: Module) => {
    setSelectedModule(module);
    setEditModule({
      name: module.name,
      image: module.image,
      description: module.description || ''
    });
    setShowEditModuleModal(true);
  };

  const openCreateLessonModal = (module: Module) => {
    setSelectedModule(module);
    setSelectedModuleIdForLesson(module.id);
    setShowCreateLessonModal(true);
  };

  const openCreateLessonModalGlobal = () => {
    setSelectedModule(null);
    const firstModuleId = courses[0]?.modules?.[0]?.id;
    if (!firstModuleId) {
      setConfirmState({
        open: true,
        title: 'Criar Módulo',
        message: 'Crie um módulo antes de adicionar uma aula.',
        onConfirm: () => {
          setConfirmState(prev => ({ ...prev, open: false }));
          setShowCreateModuleModal(true);
        }
      });
      setShowCreateModuleModal(true);
      return;
    }
    setSelectedModuleIdForLesson(firstModuleId);
    setShowCreateLessonModal(true);
  };

  const openEditLessonModal = (module: Module, lesson: Lesson) => {
    setSelectedModule(module);
    setSelectedLessonId(lesson.id);
    setEditLesson({
      title: lesson.title,
      description: (lesson as any).description || '',
      videoUrl: lesson.videoUrl,
      // Normalizar materiais existentes para evitar inputs controlados -> não controlados
      materials: (Array.isArray(lesson.materials) ? lesson.materials : []).map((m: any) => ({
        id: m.id ?? Date.now() + Math.floor(Math.random() * 1000),
        name: String(m.name || ''),
        url: String(m.url || ''),
        type: (m.type as 'link' | 'file') || 'link'
      })),
      published: lesson.published || false
    });
    setShowEditLessonModal(true);
  };

  const addMaterial = () => {
    setNewLesson({
      ...newLesson,
      materials: [...newLesson.materials, {
        id: Date.now(),
        name: '',
        url: '',
        type: 'link'
      }]
    });
  };

  const updateMaterial = (index: number, field: 'name' | 'url' | 'type', value: any) => {
    const updatedMaterials = [...newLesson.materials];
    updatedMaterials[index] = { ...updatedMaterials[index], [field]: value };
    setNewLesson({ ...newLesson, materials: updatedMaterials });
  };

  const addEditMaterial = () => {
    setEditLesson({
      ...editLesson,
      materials: [...editLesson.materials, {
        id: Date.now(),
        name: '',
        url: '',
        type: 'link'
      }]
    });
  };

  const updateEditMaterial = (index: number, field: 'name' | 'url' | 'type', value: any) => {
    const updatedMaterials = [...editLesson.materials];
    updatedMaterials[index] = { ...updatedMaterials[index], [field]: value };
    setEditLesson({ ...editLesson, materials: updatedMaterials });
  };

  const removeEditMaterial = (index: number) => {
    const updatedMaterials = editLesson.materials.filter((_, i) => i !== index);
    setEditLesson({ ...editLesson, materials: updatedMaterials });
  };

  const handleEditLesson = async () => {
    if (!selectedModule || selectedLessonId === null) return;

    // Persistir no Supabase
    const supaLessonId = (selectedModule.lessons.find(l => l.id === selectedLessonId) as any)?._supabaseId as string | undefined;
    if (supaLessonId) {
      // Preparar lista de materiais processados (somente links)
      let processedMaterials: Array<{ id: number; name: string; url: string }> = [];
      try {
        processedMaterials = (editLesson.materials || [])
          .filter((m) => m.url)
          .map((m) => ({ id: Date.now() + Math.floor(Math.random() * 1000), name: m.name || m.url!, url: m.url! }));
        await lessonsService.updateLesson(supaLessonId, { title: editLesson.title, video_url: editLesson.videoUrl });

        // Persistir materiais de link atualizados no app_settings
        try {
          const existing = (await appSettingsService.getSetting<Record<string, Array<{ name: string; url: string }>>>('lesson_material_links')) || {};
          const linkMaterials = (editLesson.materials || [])
            .filter((m) => m.url)
            .map((m) => ({ name: m.name || m.url!, url: m.url! }));
          const next = { ...existing, [String(supaLessonId)]: linkMaterials };
          await appSettingsService.setSetting('lesson_material_links', next);
        } catch (e) {
          console.warn('Falha ao salvar materiais de link em app_settings:', e);
        }

        // Atualiza lista de materiais localmente após upload
        const publish = true;
        const updatedCourses = courses.map(course => ({
          ...course,
          modules: course.modules.map(module => 
            module.id === selectedModule.id
              ? {
                  ...module,
                  lessons: module.lessons.map(lesson =>
                    lesson.id === selectedLessonId
                      ? {
                          ...lesson,
                          title: editLesson.title,
                          description: editLesson.description,
                          videoUrl: editLesson.videoUrl,
                          materials: processedMaterials,
                          published: publish
                        }
                      : lesson
                  )
                }
              : module
          )
        }));

        setCourses(updatedCourses);
        notifyUpdate();

        setSuccessMessage('Aula atualizada e publicada com sucesso!');
        
        setShowEditLessonModal(false);
        setEditLesson({ title: '', description: '', videoUrl: '', materials: [], published: false });
        setSelectedLessonId(null);
        return; // Já fizemos atualização completa acima
      } catch (e: any) {
        console.error('Erro ao atualizar aula no Supabase:', e);
        setConfirmState({
          open: true,
          title: 'Erro ao salvar materiais',
          message: typeof e?.message === 'string' 
            ? `Falha ao salvar: ${e.message}.`
            : 'Falha ao salvar materiais. Verifique sua conexão.',
          onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
        });

        // Mesmo com erro, atualizar cursos localmente para não bloquear fluxo do admin
        try {
          const publish = true;
          const updatedCourses = courses.map(course => ({
            ...course,
            modules: course.modules.map(module => 
              module.id === selectedModule.id
                ? {
                    ...module,
                    lessons: module.lessons.map(lesson =>
                      lesson.id === selectedLessonId
                        ? {
                            ...lesson,
                            title: editLesson.title,
                            description: editLesson.description,
                            videoUrl: editLesson.videoUrl,
                            materials: processedMaterials,
                            published: publish
                          }
                        : lesson
                    )
                  }
                : module
            )
          }));
          setCourses(updatedCourses);
          notifyUpdate();
        } catch {}

        // Fechar modal de edição para evitar ficar preso
        setShowEditLessonModal(false);
        setEditLesson({ title: '', description: '', videoUrl: '', materials: [], published: false });
        setSelectedLessonId(null);
      }
    }
  };

  const removeMaterial = (index: number) => {
    const updatedMaterials = newLesson.materials.filter((_, i) => i !== index);
    setNewLesson({ ...newLesson, materials: updatedMaterials });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ownerId = isEdit ? String((selectedModule as any)?._supabaseId || 'temp') : String(Date.now());
      const { publicUrl } = await uploadModuleImage(ownerId, file);
      if (publicUrl) {
        if (isEdit) {
          setEditModule({ ...editModule, image: publicUrl });
        } else {
          setNewModule({ ...newModule, image: publicUrl });
        }
      }
    } catch (err) {
      console.error('Falha ao enviar imagem do módulo:', err);
      // Fallback: usa data URL local para manter a capa mesmo sem Storage
      try {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (dataUrl) {
            if (isEdit) {
              setEditModule({ ...editModule, image: dataUrl });
            } else {
              setNewModule({ ...newModule, image: dataUrl });
            }
          }
        };
        reader.readAsDataURL(file);
      } catch (e2) {
        console.warn('Fallback de dataURL falhou, mantendo estado atual.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {syncNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2 rounded">
          {syncNotice}
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Aulas</h1>
          <p className="text-gray-600">Adicione aulas e conteúdos aos seus módulos</p>
        </div>
        <button
          onClick={() => { setNewModule({ name: '', image: '', description: '', order: (allModules.length || 0) + 1 }); setShowCreateModuleModal(true); }}
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus size={20} />
          Adicionar Módulo
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar aulas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
            <Filter size={20} />
            Filtros
          </button>
        </div>
      </div>
      {/* Modules List (sem qualquer menção a curso) */}
      <div className="space-y-4">
        {filteredModules.length > 0 ? (
          filteredModules
            .slice()
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((module) => (
              <div
                key={module.id}
                className="relative rounded-xl bg-white shadow-sm ring-1 ring-gray-200 overflow-hidden group transition hover:shadow-md hover:ring-purple-200 hover:-translate-y-[1px]"
              >
                <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-purple-500 to-indigo-500 opacity-70 group-hover:opacity-100" />
                {/* Module Header */}
                <div
                  className="flex items-center justify-between p-5 bg-white cursor-pointer transition group-hover:bg-gray-50"
                  onClick={() => toggleModule(module.id)}
                >
                  <div className="flex items-center gap-4">
                    {expandedModules.has(module.id) ? <ChevronDown size={20} className="text-gray-500" /> : <ChevronRight size={20} className="text-gray-500" />}
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center text-2xl overflow-hidden text-white shadow-sm">
                      {typeof module.image === 'string' && (module.image.startsWith('http') || module.image.startsWith('blob:') || module.image.startsWith('data:image/')) ? (
                        <img src={module.image} alt={module.name} className="w-full h-full object-cover" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="text-xl">{module.image || '📚'}</span>
                      )}
                    </div>
                    <div>
                      <h5 className="text-lg font-semibold text-gray-900">{module.name}</h5>
                      {module.description && (
                        <p className="text-sm text-gray-600">{module.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); openCreateLessonModal(module); }}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition text-sm shadow-sm"
                    >
                      <Plus size={14} className="inline mr-1" />
                      Adicionar Aula
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEditModuleModal(module); }}
                      className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition text-sm shadow-sm"
                    >
                      <Edit size={14} className="inline mr-1" />
                      Editar
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const courseId = (allModules.find(m => m.id === module.id) as any)?._courseId as string;
                        if (courseId) handleDeleteModule(courseId, module.id);
                      }}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition text-sm shadow-sm"
                    >
                      <Trash2 size={14} className="inline mr-1" />
                      Excluir
                    </button>
                  </div>
                </div>

                {/* Lessons */}
                {expandedModules.has(module.id) && (
                  <div className="border-t border-gray-200 bg-white">
                    {module.lessons.map((lesson, index) => (
                      <div
                        key={lesson.id}
                        className={`flex items-center justify-between p-4 hover:bg-gray-50 transition ${index !== module.lessons.length - 1 ? 'border-b border-gray-100' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            <Video size={16} className="text-gray-600" />
                          </div>
                          <div>
                            <h6 className="font-medium text-gray-900">{lesson.title}</h6>
                            {Array.isArray(lesson.materials) && lesson.materials.length > 0 && (
                              <p className="text-xs text-gray-500">{lesson.materials.length} material(ais)</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${lesson.published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {lesson.published ? 'Publicado' : 'Rascunho'}
                          </span>
                          <button onClick={(e) => { e.stopPropagation(); openEditLessonModal(module, lesson); }} className="text-yellow-600 hover:text-yellow-800">
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => {
                              const courseId = (allModules.find(m => m.id === module.id) as any)?._courseId as string;
                              if (courseId) handleDeleteLesson(courseId, module.id, lesson.id);
                            }}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Plus size={24} className="text-gray-400" />
            </div>
            <p className="text-gray-500 mb-4">Nenhum módulo criado ainda</p>
            <button
              onClick={() => { setNewModule({ name: '', image: '', description: '', order: 1 }); setShowCreateModuleModal(true); }}
              className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition"
            >
              Criar Primeiro Módulo
            </button>
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ ...confirmState, open: false })}
        confirmLabel="OK"
        cancelLabel="Cancel"
      />

      {/* Create Module Modal */}
      {showCreateModuleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Criar Módulo</h3>
              <button
                onClick={() => setShowCreateModuleModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome do Módulo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newModule.name}
                  onChange={(e) => setNewModule({ ...newModule, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: Módulo 1"
                  required
                />
                {formErrors.name && (
                  <p className="text-red-600 text-sm mt-1">{formErrors.name}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Imagem do Módulo
                </label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, false)}
                      className="hidden"
                      id="module-image-upload"
                    />
                    <label
                      htmlFor="module-image-upload"
                      className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg cursor-pointer transition"
                    >
                      <Upload size={16} />
                      <span>Enviar Imagem</span>
                    </label>
                    <span className="text-sm text-gray-500">ou</span>
                  </div>
                  
                  <input
                    type="text"
                    value={newModule.image}
                    onChange={(e) => setNewModule({ ...newModule, image: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    placeholder="URL da imagem ou emoji (ex: 📚)"
                  />
                </div>
                
                {newModule.image && (
                  <div className="mt-2">
                    <p className="text-sm text-gray-600 mb-2">Preview:</p>
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                      {newModule.image.startsWith('http') || newModule.image.startsWith('blob:') || newModule.image.startsWith('data:image/') ? (
                        <img 
                          src={newModule.image} 
                          alt="Preview"
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-2xl">{newModule.image}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Descrição <span className="text-gray-400">(opcional)</span>
                </label>
                <textarea
                  value={newModule.description}
                  onChange={(e) => setNewModule({ ...newModule, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição do módulo (opcional)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ordem de exibição <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={newModule.order}
                  onChange={(e) => setNewModule({ ...newModule, order: Number(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="1"
                  required
                />
                {formErrors.order && (
                  <p className="text-red-600 text-sm mt-1">{formErrors.order}</p>
                )}
              </div>
              
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowCreateModuleModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateModule}
                  disabled={!newModule.name}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Criar Módulo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          {successMessage}
        </div>
      )}

      {/* Edit Module Modal */}
      {showEditModuleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Editar Módulo</h3>
              <button
                onClick={() => setShowEditModuleModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome do Módulo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editModule.name}
                  onChange={(e) => setEditModule({ ...editModule, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: Módulo 1"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Imagem do Módulo
                </label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, true)}
                      className="hidden"
                      id="edit-module-image-upload"
                    />
                    <label
                      htmlFor="edit-module-image-upload"
                      className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg cursor-pointer transition"
                    >
                      <Upload size={16} />
                      <span>Enviar Imagem</span>
                    </label>
                    <span className="text-sm text-gray-500">ou</span>
                  </div>
                  
                  <input
                    type="text"
                    value={editModule.image}
                    onChange={(e) => setEditModule({ ...editModule, image: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    placeholder="URL da imagem ou emoji (ex: 📚)"
                  />
                </div>
                
                {editModule.image && (
                  <div className="mt-2">
                    <p className="text-sm text-gray-600 mb-2">Preview:</p>
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                      {editModule.image.startsWith('http') || editModule.image.startsWith('blob:') ? (
                        <img 
                          src={editModule.image} 
                          alt="Preview"
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-2xl">{editModule.image}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Descrição <span className="text-gray-400">(opcional)</span>
                </label>
                <textarea
                  value={editModule.description}
                  onChange={(e) => setEditModule({ ...editModule, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição do módulo (opcional)"
                />
              </div>
              
              <div className="flex justify-end gap-2">
                {editErrorMessage && (
                  <p className="text-red-600 text-sm mr-auto">{editErrorMessage}</p>
                )}
                <button
                  onClick={() => setShowEditModuleModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleEditModule}
                  disabled={!editModule.name}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Lesson Modal */}
      {showCreateLessonModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Adicionar Aula</h3>
              <button
                onClick={() => setShowCreateLessonModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              {!selectedModule && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Selecionar Módulo</label>
                  <select
                    value={selectedModuleIdForLesson ?? ''}
                    onChange={(e) => setSelectedModuleIdForLesson(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  >
                    <option value="" disabled>Escolha um módulo</option>
                    {courses.flatMap(c => c.modules || []).map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Título da Aula</label>
                <input
                  type="text"
                  value={newLesson.title}
                  onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Título da aula"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição (opcional)</label>
                <textarea
                  value={newLesson.description}
                  onChange={(e) => setNewLesson({ ...newLesson, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição da aula"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fonte do Vídeo</label>
                <div className="flex gap-4 mb-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={newLesson.sourceType === 'link'}
                      onChange={() => setNewLesson({ ...newLesson, sourceType: 'link' })}
                    />
                    <span>Link do YouTube</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={newLesson.sourceType === 'embed'}
                      onChange={() => setNewLesson({ ...newLesson, sourceType: 'embed' })}
                    />
                    <span>Embed (HTML)</span>
                  </label>
                </div>

                {newLesson.sourceType === 'link' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">URL do Vídeo</label>
                    <input
                      type="text"
                      value={newLesson.videoUrl}
                      onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                      placeholder="https://www.youtube.com/watch?v=VIDEO_ID ou https://screenrec.com/..."
                    />
                    <p className="text-xs text-gray-500 mt-1">Cole o link do YouTube ou outro provedor suportado.</p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Código Embed (HTML)</label>
                    <textarea
                      value={newLesson.embedHtml}
                      onChange={(e) => setNewLesson({ ...newLesson, embedHtml: e.target.value })}
                      rows={6}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent font-mono"
                      placeholder="Cole aqui o código embed completo (div + script)"
                    />
                    <p className="text-xs text-gray-500 mt-1">Ex.: snippet com divs e script de players como ez-video.</p>
                  </div>
                )}
              </div>
              
              {/* Materials Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Materiais (opcional)</label>
                  <button
                    onClick={addMaterial}
                    className="text-purple-600 hover:text-purple-700 text-sm"
                  >
                    <Plus size={16} className="inline mr-1" />
                    Adicionar Material
                  </button>
                </div>
                <div className="space-y-2">
                  {newLesson.materials.map((material, index) => (
                    <div key={material.id} className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg">
                      <input
                        type="text"
                        value={material.name}
                        onChange={(e) => updateMaterial(index, 'name', e.target.value)}
                        placeholder="Nome do material"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={material.url}
                        onChange={(e) => updateMaterial(index, 'url', e.target.value)}
                        placeholder="URL ou link"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <button
                        onClick={() => removeMaterial(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowCreateLessonModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateLesson}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Adicionar Aula
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Lesson Modal */}
      {showEditLessonModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Editar Aula</h3>
              <button
                onClick={() => setShowEditLessonModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Título da Aula</label>
                <input
                  type="text"
                  value={editLesson.title}
                  onChange={(e) => setEditLesson({ ...editLesson, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Título da aula"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição (opcional)</label>
                <textarea
                  value={editLesson.description}
                  onChange={(e) => setEditLesson({ ...editLesson, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição da aula"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">URL do Vídeo (Embed)</label>
                <input
                  type="text"
                  value={editLesson.videoUrl}
                  onChange={(e) => setEditLesson({ ...editLesson, videoUrl: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="https://www.youtube.com/embed/VIDEO_ID"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use o link de embed do YouTube ou outra plataforma
                </p>
              </div>

              {/* Materials Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Materiais (opcional)</label>
                  <button
                    onClick={addEditMaterial}
                    className="text-purple-600 hover:text-purple-700 text-sm"
                  >
                    <Plus size={16} className="inline mr-1" />
                    Adicionar Material
                  </button>
                </div>
                <div className="space-y-2">
                  {editLesson.materials.map((material, index) => (
                    <div key={material.id} className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg">
                      <input
                        type="text"
                        value={material.name}
                        onChange={(e) => updateEditMaterial(index, 'name', e.target.value)}
                        placeholder="Nome do material"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={material.url}
                        onChange={(e) => updateEditMaterial(index, 'url', e.target.value)}
                        placeholder="URL ou link"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <button
                        onClick={() => removeEditMaterial(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
              <div className="flex justify-end items-center">
                <button
                  onClick={() => setShowEditLessonModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleEditLesson}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Salvar Alterações
                </button>
                
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};