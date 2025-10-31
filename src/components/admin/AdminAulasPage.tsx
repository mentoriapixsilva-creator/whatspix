import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Video, X, Search, FileText, Download } from 'lucide-react';
import { Module, Lesson } from '../../types/courseTypes';
import { saveCourseData, loadCourseData } from '../../services/courseService';
import { convertModulesToCourses, saveAdminCourses } from '../../services/dataService';
import { coursesService } from '../../services/supabaseService';
import { supabase } from '../../lib/supabase';

// Função para extrair o ID do vídeo do YouTube
const getCleanVideoUrl = (url: string): string => {
  const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:m\.)?(?:youtube\.com|youtu\.be)\/(?:watch\?v=|embed\/|v\/|)([^\s&]+)/;
  const match = url.match(youtubeRegex);
  return match && match[1] ? `https://www.youtube.com/embed/${match[1]}` : url;
};

export const AdminAulasPage = () => {
  const [courseId, setCourseId] = useState<string | null>(null);
  const [loadingCourse, setLoadingCourse] = useState(true);
  // Estados para os modais
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [showLessonModal, setshowLessonModal] = useState(false);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Estados para os formulários
  const [moduleForm, setModuleForm] = useState({
    name: '',
    title: '',
    description: '',
    image: '📚',
    order: 1
  });
  
  const [lessonForm, setLessonForm] = useState({
    title: '',
    videoUrl: '',
    duration: '',
    materials: [] as Array<{ name: string; file: File | null }>,
    published: false
  });

  // Estado para os módulos
  const [modules, setModules] = useState<Module[]>([]);

  useEffect(() => {
    const initializeCourse = async () => {
      setLoadingCourse(true);
      const DEFAULT_COURSE_TITLE = 'Curso Administrativo Padrão';
      let currentCourseId: string | null = null;

      // Tentar carregar o curso existente
      const { data: existingCourses, error: fetchError } = await supabase
        .from('courses')
        .select('id')
        .eq('title', DEFAULT_COURSE_TITLE)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = No rows found
        console.error('Erro ao buscar curso padrão:', fetchError);
      }

      if (existingCourses) {
        currentCourseId = existingCourses.id;
      } else {
        // Se não existir, criar um novo curso padrão
        const { data: newCourse, error: createError } = await coursesService.createCourse({
          title: DEFAULT_COURSE_TITLE,
          description: 'Este é o curso padrão para administração de aulas.',
          instructor: 'Admin',
          duration: '00:00',
          level: 'Iniciante',
          thumbnail: '',
          students: 0,
          rating: 0,
          price: '0.00',
          published: false,
        });

        if (createError) {
          console.error('Erro ao criar curso padrão:', createError);
        } else if (newCourse) {
          currentCourseId = newCourse.id;
        }
      }

      setCourseId(currentCourseId);
      setLoadingCourse(false);

      if (currentCourseId) {
        const data = await loadCourseData(currentCourseId);
        setModules(data.length > 0 ? data : [
          {
            id: 1,
            name: 'Fundamentos WhatsApp Marketing',
            image: '📱',
            title: 'Domine os Fundamentos',
            description: 'Aprenda desde o básico até estratégias avançadas',
            order: 1,
            lessons: [
              {
                id: 1,
                title: 'Introdução ao WhatsApp Business',
                videoUrl: '',
                duration: '10:00',
                materials: [],
                published: false
              }
            ]
          }
        ]);
      }
    };

    initializeCourse();
  }, []);

  useEffect(() => {
    if (!courseId) return;
    const verifyConsistency = async () => {
      const adminData = await loadCourseData(courseId);
      if (JSON.stringify(adminData) !== JSON.stringify(modules)) {
        setModules(adminData);
      }
    };
    
    window.addEventListener('focus', verifyConsistency);
    return () => window.removeEventListener('focus', verifyConsistency);
  }, [modules, courseId]);

  // Salvar módulos no Supabase quando houver alterações
  useEffect(() => {
    if (!courseId) return;
    saveCourseData(courseId, modules);
  }, [modules, courseId]);

  // Funções para manipular módulos
  const handleAddModule = () => {
    setEditingModule(null);
    setModuleForm({
      name: '',
      title: '',
      description: '',
      image: '📚',
      order: modules.length + 1
    });
    setShowModuleModal(true);
  };

  const handleEditModule = (module: Module) => {
    setEditingModule(module);
    setModuleForm({
      name: module.name,
      title: module.title,
      description: module.description || '',
      image: module.image,
      order: module.order
    });
    setShowModuleModal(true);
  };

  const handleSaveModule = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingModule) {
      // Atualizar módulo existente
      const updatedModules = modules.map(m => 
        m.id === editingModule.id 
          ? { 
              ...m, 
              name: moduleForm.name,
              title: moduleForm.title,
              description: moduleForm.description,
              image: moduleForm.image,
              order: parseInt(moduleForm.order.toString()) 
            } 
          : m
      );
      setModules(updatedModules);
    } else {
      // Adicionar novo módulo
      const newModule: Module = {
        id: Date.now(),
        name: moduleForm.name,
        title: moduleForm.title,
        description: moduleForm.description || '',
        image: moduleForm.image,
        order: parseInt(moduleForm.order.toString()),
        lessons: []
      };
      setModules([...modules, newModule]);
    }
    
    setShowModuleModal(false);
  };

  const handleDeleteModule = (module: Module) => {
    if (window.confirm('Tem certeza que deseja excluir este módulo? Esta ação não pode ser desfeita.')) {
      setModules(modules.filter(m => m.id !== module.id));
    }
  };

  // Funções para manipular aulas
  const handleAddLesson = (module: Module) => {
    setSelectedModule(module);
    setEditingLesson(null);
    setLessonForm({
      title: '',
      videoUrl: '',
      duration: '',
      materials: [],
      published: false
    });
    setShowLessonModal(true);
  };

  const handleEditLesson = (module: Module, lesson: Lesson) => {
    setSelectedModule(module);
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      videoUrl: lesson.videoUrl,
      duration: lesson.duration || '',
      materials: lesson.materials?.map(m => ({ name: m.name, file: null })) || [],
      published: lesson.published
    });
    setShowLessonModal(true);
  };

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModule) return;

    const updatedLesson: Lesson = {
      id: editingLesson ? editingLesson.id : Date.now(),
      title: lessonForm.title,
      videoUrl: getCleanVideoUrl(lessonForm.videoUrl), // Limpar a URL do vídeo
      duration: lessonForm.duration || '00:00',
      materials: editingLesson?.materials || [],
      published: lessonForm.published
    };

    setModules(prevModules => {
      return prevModules.map(m => {
        if (m.id === selectedModule.id) {
          if (editingLesson) {
            // Atualizar aula existente
            return {
              ...m,
              lessons: m.lessons.map(l => 
                l.id === editingLesson.id ? updatedLesson : l
              )
            };
          } else {
            // Adicionar nova aula
            return {
              ...m,
              lessons: [...m.lessons, updatedLesson]
            };
          }
        }
        return m;
      });
    });

    // Resetar o formulário
    setLessonForm({
      title: '',
      videoUrl: '',
      duration: '',
      materials: [],
      published: false
    });
    
    setShowLessonModal(false);
    setSelectedModule(null);
    setEditingLesson(null);
  };

  const handleDeleteLesson = (moduleId: number, lessonId: number) => {
    if (window.confirm('Tem certeza que deseja excluir esta aula?')) {
      setModules(modules.map(m => 
        m.id === moduleId 
          ? { ...m, lessons: m.lessons.filter(l => l.id !== lessonId) } 
          : m
      ));
    }
  };

  // Filtrar módulos e aulas com base no termo de busca
  const filteredModules = searchTerm
    ? modules
        .map(module => ({
          ...module,
          lessons: module.lessons.filter((lesson: Lesson) =>
            lesson.title.toLowerCase().includes(searchTerm.toLowerCase())
          )
        }))
        .filter((module: Module) => 
          module.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
          (module.lessons && module.lessons.length > 0) ||
          module.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (module.description && module.description.toLowerCase().includes(searchTerm.toLowerCase()))
        )
    : modules;

  return (
    <div className="space-y-6 p-6">
      {/* Header e Busca */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Gerenciar Aulas</h2>
          <p className="text-gray-600 mt-1">Organize módulos e aulas do curso</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
            placeholder="Buscar módulos e aulas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <button
          onClick={handleAddModule}
          className="flex items-center gap-2 bg-gradient-to-r from-[#075e54] to-[#128c7e] text-white px-6 py-2.5 rounded-lg font-medium hover:shadow-lg transition whitespace-nowrap"
        >
          <Plus size={18} />
          Novo Módulo
        </button>
      </div>

      {/* Lista de Módulos */}
      <div className="space-y-6">
        {filteredModules.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100">
            <p className="text-gray-500 mb-4">Nenhum módulo encontrado</p>
            <button
              onClick={handleAddModule}
              className="inline-flex items-center gap-2 text-[#128c7e] hover:text-[#0d6e63] font-medium"
            >
              <Plus size={16} />
              Criar meu primeiro módulo
            </button>
          </div>
        ) : (
          filteredModules.map((module: Module) => (
            <div key={module.id} className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
              <div className="p-5 border-b border-gray-100 flex justify-between items-start">
                <div className="flex items-start gap-4">
                  <div className="bg-[#e8f5e9] w-12 h-12 rounded-lg flex items-center justify-center text-2xl">
                    {module.image}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{module.name}</h3>
                    <p className="text-gray-600">{module.title}</p>
                    {module.description && (
                      <p className="text-sm text-gray-500 mt-1">{module.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEditModule(module)}
                    className="p-2 text-gray-500 hover:text-[#128c7e] hover:bg-gray-50 rounded-lg transition"
                    title="Editar módulo"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => handleDeleteModule(module)}
                    className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                    title="Excluir módulo"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              
              <div className="p-4 bg-gray-50 flex justify-between items-center">
                <h4 className="font-medium text-gray-700">Aulas ({module.lessons.length})</h4>
                <button
                  onClick={() => handleAddLesson(module)}
                  className="flex items-center gap-2 text-sm text-[#128c7e] hover:text-[#0d6e63] font-medium"
                >
                  <Plus size={16} />
                  Adicionar Aula
                </button>
              </div>
              
              {module.lessons.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.id} className="hover:bg-gray-50 transition">
                      <div className="px-5 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="bg-gray-100 p-2 rounded-lg">
                            <Video className="h-5 w-5 text-gray-500" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{lesson.title}</h4>
                            {lesson.duration && (
                              <span className="text-sm text-gray-500">
                                Duração: {lesson.duration}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditLesson(module, lesson)}
                            className="p-2 text-gray-500 hover:text-[#128c7e] hover:bg-gray-100 rounded-lg transition"
                            title="Editar aula"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteLesson(module.id, lesson.id)}
                            className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                            title="Excluir aula"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      
                      {lesson.materials && lesson.materials.length > 0 && (
                        <div className="px-5 pb-4 -mt-2">
                          <div className="pl-9 text-sm text-gray-600">
                            <span className="font-medium">Materiais:</span>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {lesson.materials.map((material) => (
                                <a
                                  key={material.id}
                                  href={material.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-xs transition"
                                >
                                  <FileText size={12} />
                                  {material.name}
                                  <Download size={12} className="ml-1" />
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-5 text-center text-gray-500">
                  Nenhuma aula cadastrada neste módulo
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal de Módulo */}
      {showModuleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingModule ? 'Editar Módulo' : 'Novo Módulo'}
                </h3>
                <button
                  onClick={() => setShowModuleModal(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSaveModule} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome do Módulo *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                    value={moduleForm.name}
                    onChange={(e) => setModuleForm({...moduleForm, name: e.target.value})}
                    placeholder="Ex: Módulo 1 - Fundamentos"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título do Módulo *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                    value={moduleForm.title}
                    onChange={(e) => setModuleForm({...moduleForm, title: e.target.value})}
                    placeholder="Ex: Introdução ao WhatsApp Marketing"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                    value={moduleForm.description}
                    onChange={(e) => setModuleForm({...moduleForm, description: e.target.value})}
                    placeholder="Descreva o que será abordado neste módulo"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ícone
                  </label>
                  <div className="flex gap-2">
                    {['📚', '🎓', '📱', '💡', '🤖', '📊', '📈', '🔧'].map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        className={`text-2xl p-2 rounded-lg ${moduleForm.image === icon ? 'bg-[#e8f5e9]' : 'bg-gray-100 hover:bg-gray-200'}`}
                        onClick={() => setModuleForm({...moduleForm, image: icon})}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModuleModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#128c7e] text-white rounded-lg hover:bg-[#0d6e63] transition"
                  >
                    {editingModule ? 'Salvar Alterações' : 'Criar Módulo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Aula */}
      {showLessonModal && selectedModule && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingLesson ? 'Editar Aula' : 'Nova Aula'}
                  <span className="block text-sm font-normal text-gray-500 mt-1">
                    Módulo: {selectedModule.name}
                  </span>
                </h3>
                <button
                  onClick={() => setShowLessonModal(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSaveLesson} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título da Aula *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({...lessonForm, title: e.target.value})}
                    placeholder="Ex: Introdução ao WhatsApp Business"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      URL do Vídeo (YouTube) *
                    </label>
                    <input
                      type="url"
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                      value={lessonForm.videoUrl}
                      onChange={(e) => setLessonForm({...lessonForm, videoUrl: e.target.value})}
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duração (opcional)
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#128c7e] focus:border-transparent"
                      value={lessonForm.duration}
                      onChange={(e) => setLessonForm({...lessonForm, duration: e.target.value})}
                      placeholder="Ex: 12:45"
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Materiais de Apoio
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setLessonForm({
                          ...lessonForm,
                          materials: [...lessonForm.materials, { name: '', file: null }]
                        });
                      }}
                      className="text-sm text-[#128c7e] hover:text-[#0d6e63] flex items-center gap-1"
                    >
                      <Plus size={16} /> Adicionar Material
                    </button>
                  </div>
                  
                  <div className="space-y-3 mt-2">
                    {lessonForm.materials.map((material, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <div className="flex-1">
                          <input
                            type="text"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            value={material.name}
                            onChange={(e) => {
                              const newMaterials = [...lessonForm.materials];
                              newMaterials[index].name = e.target.value;
                              setLessonForm({...lessonForm, materials: newMaterials});
                            }}
                            placeholder="Nome do arquivo"
                          />
                        </div>
                        <div className="flex-shrink-0">
                          <label className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm cursor-pointer bg-white hover:bg-gray-50">
                            <FileText size={16} className="mr-2 text-gray-500" />
                            {material.file ? material.file.name : 'Selecionar'}
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                const newMaterials = [...lessonForm.materials];
                                newMaterials[index].file = file;
                                if (file) {
                                  newMaterials[index].name = file.name;
                                }
                                setLessonForm({...lessonForm, materials: newMaterials});
                              }}
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newMaterials = lessonForm.materials.filter((_, i) => i !== index);
                            setLessonForm({...lessonForm, materials: newMaterials});
                          }}
                          className="p-2 text-gray-400 hover:text-red-500"
                          title="Remover"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Publicar Aula
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={`text-sm p-2 rounded-lg ${lessonForm.published ? 'bg-[#e8f5e9]' : 'bg-gray-100 hover:bg-gray-200'}`}
                      onClick={() => setLessonForm({...lessonForm, published: true})}
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      className={`text-sm p-2 rounded-lg ${!lessonForm.published ? 'bg-[#e8f5e9]' : 'bg-gray-100 hover:bg-gray-200'}`}
                      onClick={() => setLessonForm({...lessonForm, published: false})}
                    >
                      Não
                    </button>
                  </div>
                </div>
                
                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowLessonModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#128c7e] text-white rounded-lg hover:bg-[#0d6e63] transition"
                  >
                    {editingLesson ? 'Salvar Alterações' : 'Adicionar Aula'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

