Módulos > Aulas.">
import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, Search, Filter, X, ChevronDown, ChevronRight, Video, FileText, Link, Upload, Image as ImageIcon } from 'lucide-react';
import { loadSharedCourses, SharedCourse, saveAdminCourses } from '../../services/dataService';

interface Module {
  id: string;
  name: string;
  image: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  materials?: Material[];
  published: boolean;
}

interface Material {
  id: string;
  name: string;
  type: 'file' | 'link';
  url: string;
}

export const AdminCoursesPage = () => {
  const [courses, setCourses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModuleModal, setShowCreateModuleModal] = useState(false);
  const [showEditModuleModal, setShowEditModuleModal] = useState(false);
  const [showCreateLessonModal, setShowCreateLessonModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<SharedCourse | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  
  // Form states
  const [newModule, setNewModule] = useState({ name: '', image: '', description: '' });
  const [editModule, setEditModule] = useState({ name: '', image: '', description: '' });
  const [newLesson, setNewLesson] = useState({ 
    title: '', 
    description: '', 
    videoUrl: '', 
    materials: [] as Material[] 
  });

  // Função para salvar no localStorage e disparar evento
  const saveAndNotify = (updatedCourses: SharedCourse[]) => {
    saveAdminCourses(updatedCourses);
    // Disparar evento para notificar outros componentes
    window.dispatchEvent(new CustomEvent('coursesUpdated'));
  };

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setCourses(coursesData || []);
        
        // Se não houver cursos, criar um curso padrão
        if (!coursesData || coursesData.length === 0) {
          const defaultCourse: SharedCourse = {
            id: '1',
            title: 'Curso Principal',
            description: 'Curso principal da plataforma',
            instructor: 'Administrador',
            duration: '0 horas',
            level: 'Básico',
            thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=600&fit=crop',
            students: 0,
            rating: 0,
            price: 'R$ 0,00',
            published: true,
            createdAt: new Date().toISOString(),
            modules: []
          };
          setCourses([defaultCourse]);
          saveAndNotify([defaultCourse]);
        }
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  const filteredCourses = courses.filter(course =>
    course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.instructor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateModule = () => {
    if (!selectedCourse || !newModule.name) return;

    const module: Module = {
      id: Date.now().toString(),
      name: newModule.name,
      image: newModule.image || '📚', // Emoji padrão se não tiver imagem
      description: newModule.description,
      order: (selectedCourse.modules?.length || 0) + 1,
      lessons: []
    };

    const updatedCourse = {
      ...selectedCourse,
      modules: [...(selectedCourse.modules || []), module]
    };

    const updatedCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
    setCourses(updatedCourses);
    saveAndNotify(updatedCourses);
    
    setShowCreateModuleModal(false);
    setNewModule({ name: '', image: '', description: '' });
  };

  const handleEditModule = () => {
    if (!selectedCourse || !selectedModule || !editModule.name) return;

    const updatedModule = {
      ...selectedModule,
      name: editModule.name,
      image: editModule.image || '📚',
      description: editModule.description
    };

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules?.map(m => m.id === selectedModule.id ? updatedModule : m) || []
    };

    const updatedCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
    setCourses(updatedCourses);
    saveAndNotify(updatedCourses);
    
    setShowEditModuleModal(false);
    setEditModule({ name: '', image: '', description: '' });
    setSelectedModule(null);
  };

  const handleCreateLesson = () => {
    if (!selectedCourse || !selectedModule || !newLesson.title || !newLesson.videoUrl) return;

    const lesson: Lesson = {
      id: Date.now().toString(),
      ...newLesson,
      published: false
    };

    const updatedModule = {
      ...selectedModule,
      lessons: [...selectedModule.lessons, lesson]
    };

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules?.map(m => m.id === selectedModule.id ? updatedModule : m) || [updatedModule]
    };

    const updatedCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
    setCourses(updatedCourses);
    saveAndNotify(updatedCourses);
    
    setShowCreateLessonModal(false);
    setNewLesson({ title: '', description: '', videoUrl: '', materials: [] });
  };

  const handleDeleteModule = (courseId: string, moduleId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este módulo e todas as suas aulas?')) return;

    const updatedCourse = courses.find(c => c.id === courseId);
    if (!updatedCourse) return;

    const updatedModules = updatedCourse.modules?.filter(m => m.id !== moduleId) || [];
    const courseWithUpdatedModules = { ...updatedCourse, modules: updatedModules };

    const updatedCourses = courses.map(c => c.id === courseId ? courseWithUpdatedModules : c);
    setCourses(updatedCourses);
    saveAndNotify(updatedCourses);
  };

  const handleDeleteLesson = (courseId: string, moduleId: string, lessonId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta aula?')) return;

    const updatedCourse = courses.find(c => c.id === courseId);
    if (!updatedCourse) return;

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
    saveAndNotify(updatedCourses);
  };

  const toggleModule = (moduleId: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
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
    setShowCreateLessonModal(true);
  };

  const addMaterial = () => {
    setNewLesson({
      ...newLesson,
      materials: [...newLesson.materials, {
        id: Date.now().toString(),
        name: '',
        type: 'link',
        url: ''
      }]
    });
  };

  const updateMaterial = (index: number, field: keyof Material, value: string) => {
    const updatedMaterials = [...newLesson.materials];
    updatedMaterials[index] = { ...updatedMaterials[index], [field]: value };
    setNewLesson({ ...newLesson, materials: updatedMaterials });
  };

  const removeMaterial = (index: number) => {
    const updatedMaterials = newLesson.materials.filter((_, i) => i !== index);
    setNewLesson({ ...newLesson, materials: updatedMaterials });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean = false) => {
    const file = e.target.files?.[0];
    if (file) {
      // Para demonstração, vamos usar uma URL de placeholder
      // Em um sistema real, aqui faria o upload da imagem
      const imageUrl = URL.createObjectURL(file);
      if (isEdit) {
        setEditModule({ ...editModule, image: imageUrl });
      } else {
        setNewModule({ ...newModule, image: imageUrl });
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Cursos</h1>
          <p className="text-gray-600">Adicione módulos e aulas ao seu curso</p>
        </div>
        <button
          onClick={() => setShowCreateModuleModal(true)}
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus size={20} />
          Novo Módulo
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar cursos..."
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

      {/* Courses List */}
      <div className="space-y-6">
        {filteredCourses.map((course) => (
          <div key={course.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Course Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div>
                    <h3 className="text-xl font-bold">{course.title}</h3>
                    <p className="text-white/80">{course.instructor}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedCourse(course)}
                    className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition"
                  >
                    Gerenciar Aulas
                  </button>
                </div>
              </div>
            </div>

            {/* Modules Section */}
            {selectedCourse?.id === course.id && (
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-gray-900">Aulas do Curso</h4>
                  <button
                    onClick={() => setShowCreateModuleModal(true)}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                  >
                    <Plus size={16} />
                    Novo Módulo
                  </button>
                </div>

                {course.modules && course.modules.length > 0 ? (
                  <div className="space-y-4">
                    {course.modules.map((module) => (
                      <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        {/* Module Header */}
                        <div
                          className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                          onClick={() => toggleModule(module.id)}
                        >
                          <div className="flex items-center gap-3">
                            {expandedModules.has(module.id) ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center text-2xl overflow-hidden">
                              {module.image && module.image.startsWith('http') || module.image.startsWith('blob:') ? (
                                <img 
                                  src={module.image} 
                                  alt={module.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{module.image || '📚'}</span>
                              )}
                            </div>
                            <div>
                              <h5 className="font-bold text-gray-900">{module.name}</h5>
                              {module.description && (
                                <p className="text-sm text-gray-600">{module.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openCreateLessonModal(module);
                              }}
                              className="bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition text-sm"
                            >
                              <Plus size={14} className="inline mr-1" />
                              Adicionar Aula
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModuleModal(module);
                              }}
                              className="bg-yellow-600 text-white px-3 py-1 rounded-lg hover:bg-yellow-700 transition text-sm"
                            >
                              <Edit size={14} className="inline mr-1" />
                              Editar
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteModule(course.id, module.id);
                              }}
                              className="bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700 transition text-sm"
                            >
                              <Trash2 size={14} className="inline mr-1" />
                              Excluir
                            </button>
                          </div>
                        </div>

                        {/* Lessons */}
                        {expandedModules.has(module.id) && (
                          <div className="border-t border-gray-200">
                            {module.lessons.map((lesson, index) => (
                              <div
                                key={lesson.id}
                                className={`flex items-center justify-between p-4 hover:bg-gray-50 ${
                                  index !== module.lessons.length - 1 ? 'border-b border-gray-100' : ''
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                    <Video size={16} className="text-gray-600" />
                                  </div>
                                  <div>
                                    <h6 className="font-medium text-gray-900">{lesson.title}</h6>
                                    {lesson.description && (
                                      <p className="text-sm text-gray-600">{lesson.description}</p>
                                    )}
                                    {lesson.materials && lesson.materials.length > 0 && (
                                      <p className="text-xs text-gray-500">
                                        {lesson.materials.length} material(ais)
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs px-2 py-1 rounded-full ${
                                    lesson.published 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {lesson.published ? 'Publicado' : 'Rascunho'}
                                  </span>
                                  <button
                                    onClick={() => handleDeleteLesson(course.id, module.id, lesson.id)}
                                    className="text-red-600 hover:text-red-800"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            ))}
                            
                            {/* Adicionar Aula dentro do módulo expandido */}
                            <div className="p-4 border-t border-gray-100">
                              <button
                                onClick={() => openCreateLessonModal(module)}
                                className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-600 px-4 py-3 rounded-lg hover:bg-blue-100 transition"
                              >
                                <Plus size={16} />
                                Adicionar Aula
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Plus size={24} className="text-gray-400" />
                    </div>
                    <p className="text-gray-500 mb-4">Nenhum módulo criado ainda</p>
                    <button
                      onClick={() => setShowCreateModuleModal(true)}
                      className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition"
                    >
                      Criar Primeiro Módulo
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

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
                      {newModule.image.startsWith('http') || newModule.image.startsWith('blob:') ? (
                        <img 
                          src={newModule.image} 
                          alt="Preview"
                          className="w-full h-full object-cover"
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
                <label className="block text-sm font-medium text-gray-700 mb-2">URL do Vídeo (Embed)</label>
                <input
                  type="text"
                  value={newLesson.videoUrl}
                  onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })}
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
                      <select
                        value={material.type}
                        onChange={(e) => updateMaterial(index, 'type', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      >
                        <option value="link">Link</option>
                        <option value="file">Arquivo</option>
                      </select>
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
    </div>
  );
};