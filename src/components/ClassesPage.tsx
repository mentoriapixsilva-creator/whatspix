import { GraduationCap, Play, Clock, User, Star, BookOpen, ChevronRight, CheckCircle, Lock } from 'lucide-react';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import { useState, useEffect } from 'react';

export const ClassesPage = () => {
  const [classes, setClasses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<SharedCourse | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setClasses(coursesData || []);
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  const toggleModule = (moduleId: number) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
  };

  const handleLessonClick = (course: SharedCourse, lesson: any) => {
    if (lesson.published) {
      // Aqui abriria o player de vídeo
      console.log('Abrir aula:', lesson.title);
      // Em um sistema real, abriria um modal ou redirecionaria para a página da aula
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  if (selectedCourse) {
    return (
      <div className="space-y-6">
        {/* Header do Curso */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <button
            onClick={() => setSelectedCourse(null)}
            className="flex items-center gap-2 text-[#075e54] hover:text-[#128c7e] mb-4 transition"
          >
            <ChevronRight size={20} className="rotate-180" />
            Voltar para Cursos
          </button>
          
          <div className="flex items-start gap-6">
            <div className="w-32 h-32 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-xl flex items-center justify-center text-5xl flex-shrink-0">
              🎓
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedCourse.title}</h2>
              <p className="text-gray-600 mb-4">{selectedCourse.description}</p>
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <User size={16} />
                  <span>{selectedCourse.instructor}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{selectedCourse.duration}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span>{selectedCourse.rating}</span>
                </div>
                <span className="px-3 py-1 bg-[#25d366]/10 text-[#075e54] rounded-full font-medium">
                  {selectedCourse.level}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Módulos e Aulas */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <BookOpen size={22} className="text-[#25d366]" />
            Conteúdo do Curso
          </h3>
          
          <div className="space-y-4">
            {selectedCourse.modules?.map((module) => (
              <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
                {/* Header do Módulo */}
                <div
                  className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                  onClick={() => toggleModule(module.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-2xl">
                      {module.image}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{module.title}</h4>
                      <p className="text-sm text-gray-600">{module.description}</p>
                    </div>
                  </div>
                  <ChevronRight
                    size={20}
                    className={`text-gray-400 transition-transform ${
                      expandedModules.has(module.id) ? 'rotate-90' : ''
                    }`}
                  />
                </div>

                {/* Aulas do Módulo */}
                {expandedModules.has(module.id) && (
                  <div className="border-t border-gray-200">
                    {module.lessons.map((lesson, index) => (
                      <div
                        key={lesson.id}
                        className={`flex items-center justify-between p-4 hover:bg-gray-50 transition cursor-pointer ${
                          index !== module.lessons.length - 1 ? 'border-b border-gray-100' : ''
                        }`}
                        onClick={() => handleLessonClick(selectedCourse, lesson)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            {lesson.published ? (
                              <Play size={16} className="text-[#25d366]" />
                            ) : (
                              <Lock size={16} className="text-gray-400" />
                            )}
                          </div>
                          <div>
                            <h5 className="font-medium text-gray-900">{lesson.title}</h5>
                            {lesson.duration && (
                              <p className="text-sm text-gray-600 flex items-center gap-1">
                                <Clock size={14} />
                                {lesson.duration}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {lesson.published ? (
                            <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                              Disponível
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                              Em breve
                            </span>
                          )}
                          {lesson.completed && (
                            <CheckCircle size={16} className="text-green-500" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <GraduationCap size={32} />
          <h2 className="text-3xl font-bold">Aulas & Treinamentos</h2>
        </div>
        <p className="text-white/90 text-lg">
          Aprenda estratégias avançadas de WhatsApp Marketing
        </p>
      </div>

      {/* Lista de Cursos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((classItem) => (
          <div
            key={classItem.id}
            className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition cursor-pointer"
            onClick={() => setSelectedCourse(classItem)}
          >
            <div className="relative">
              <img
                src={classItem.thumbnail}
                alt={classItem.title}
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-[#25d366] text-white p-3 rounded-full shadow-lg">
                <Play size={20} />
              </div>
              <div className="absolute bottom-4 left-4">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/90 text-gray-900">
                  {classItem.level}
                </span>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                {classItem.title}
              </h3>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {classItem.description}
              </p>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1 text-sm">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span className="font-semibold">{classItem.rating}</span>
                  <span className="text-gray-500">({classItem.students})</span>
                </div>
                <span className="text-[#075e54] font-bold">{classItem.price}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <User size={16} />
                  <span>{classItem.instructor}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{classItem.duration}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};