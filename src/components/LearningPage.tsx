import { useState, useEffect, useRef, lazy, Suspense } from 'react';
const ReactPlayer = lazy(() => import('react-player'));
import EmbedHtmlPlayer from './EmbedHtmlPlayer';
import { Play, Clock, BookOpen, CheckCircle, Bookmark as BookmarkIcon, TrendingUp, Award, Users, Calendar, Video, FileText, Download, X, ChevronRight, Filter, Search } from 'lucide-react';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import {
  getStudentProgress,
  updateStudentProgress,
  getBookmarks,
  addBookmark,
  removeBookmark,
  getAllCourseStats,
  calculateCourseProgress,
  getStudentProgressSync,
  getBookmarksSync,
  getAllCourseStatsSync,
  calculateCourseProgressSync,
  getCleanVideoUrl,
  isScreenrecUrl,
  getScreenrecEmbedUrl,
  getYouTubeThumbnail,
  formatDuration
} from '../services/learningService';
import type { Bookmark } from '../services/learningService';
import { useAuth } from '../contexts/AuthContext';

export const LearningPage = () => {
  const { user, profile } = useAuth();
  const [activeView, setActiveView] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'courses' | 'progress' | 'bookmarks'>('courses');
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [courses, setCourses] = useState<SharedCourse[]>([]); // Adicionado useState para gerenciar os cursos
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  // Carregar cursos inicialmente
  useEffect(() => {
    const loadData = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setCourses(coursesData);
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setCourses([]);
      }
    };
    
    loadData();
  }, []);

  // Adicionar listener para atualizações de cursos
  useEffect(() => {
    const handleCoursesUpdated = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setCourses(coursesData);
      } catch (error) {
        console.error('Erro ao atualizar cursos:', error);
        setCourses([]);
      }
    };
    window.addEventListener('coursesUpdated', handleCoursesUpdated);
    return () => window.removeEventListener('coursesUpdated', handleCoursesUpdated);
  }, []);
  

  const studentProgress = getStudentProgressSync() || [];
  // Carregar bookmarks do Supabase
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const bms = await getBookmarks();
        if (mounted) setBookmarks(bms);
      } catch (e) {
        setBookmarks([]);
      }
    })();

    const onBookmarks = async () => {
      try {
        const bms = await getBookmarks();
        setBookmarks(bms);
      } catch {}
    };
    window.addEventListener('bookmarksUpdated', onBookmarks as EventListener);
    return () => {
      mounted = false;
      window.removeEventListener('bookmarksUpdated', onBookmarks as EventListener);
    };
  }, []);
  const courseStats = getAllCourseStatsSync() || {};

  // Filtrar cursos
  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = filterLevel === 'all' || 
                          (filterLevel === 'beginner' && course.level === 'Básico') ||
                          (filterLevel === 'intermediate' && course.level === 'Intermediário') ||
                          (filterLevel === 'advanced' && course.level === 'Avançado');
    
    return matchesSearch && matchesLevel;
  });

  // Filtrar cursos do aluno
  const enrolledCourses = filteredCourses.filter(course => {
    // Em um sistema real, verificaria se o aluno está inscrito
    return true; // Por enquanto, todos os cursos estão disponíveis
  });

  // Obter aulas do curso selecionado
  const selectedCourseData = courses.find(c => c.id === selectedCourse);
  const courseLessons = selectedCourseData?.modules?.flatMap(module => module.lessons) || [];

  // Progresso do curso atual
  const currentCourseProgress = selectedCourse ? calculateCourseProgressSync(selectedCourse) : 0;
  const currentCourseStats = selectedCourse ? courseStats[selectedCourse] : null;

  // Controle de vídeo com ReactPlayer
  const playerRef = useRef<ReactPlayer>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    // Atualizar módulo selecionado quando curso/aula mudarem
    if (selectedCourse && selectedLesson) {
      const course = courses.find(c => c.id === selectedCourse);
      const module = course?.modules?.find(m => m.lessons.some(l => l.id.toString() === selectedLesson));
      setSelectedModuleId(module?.id || null);
    } else {
      setSelectedModuleId(null);
    }

    // Com ReactPlayer, progresso é tratado via onProgress
    setVideoProgress(0);
    setCurrentTime(0);
    setIsPlaying(false);
  }, [selectedCourse, selectedLesson]);

  const handleLessonClick = async (courseId: string, lessonId: string) => {
    setSelectedCourse(courseId);
    setSelectedLesson(lessonId);
    setShowVideoPlayer(true);
    setVideoProgress(0);
    setIsPlaying(false);
    
    // Marcar aula como iniciada
    if (courseId && lessonId) {
      try {
        const course = courses.find(c => c.id === courseId);
        const module = course?.modules?.find(m => m.lessons.some(l => l.id.toString() === lessonId));
        await updateStudentProgress(courseId || '', lessonId || '', { moduleId: module?.id });
      } catch (error) {
        console.error('Erro ao marcar aula como iniciada:', error);
      }
    }
  };

  const handleBookmark = async (courseId: string, lessonId: string) => {
    const lesson = courseLessons.find(l => l.id.toString() === lessonId);
    if (lesson && playerRef.current) {
      try {
        const now = playerRef.current.getCurrentTime();
        await addBookmark(courseId, lessonId, now);
        await getBookmarks();
      } catch (error) {
        console.error('Erro ao adicionar bookmark:', error);
      }
    }
  };

  const handleVideoSeek = (position: number) => {
    if (playerRef.current) {
      playerRef.current.seekTo(position, 'seconds');
    }
  };

  const togglePlayPause = () => {
    setIsPlaying(prev => !prev);
  };

  const onPlayerProgress = (state: { played: number; playedSeconds: number }) => {
    setVideoProgress(state.played * 100);
    setCurrentTime(state.playedSeconds);
    if (selectedCourse && selectedLesson) {
      if (Math.floor(state.playedSeconds) % 10 === 0) {
        updateStudentProgress(selectedCourse || '', selectedLesson || '', {
          moduleId: selectedModuleId || undefined,
          watchTime: Math.floor(state.playedSeconds)
        }).catch(error => console.error('Erro ao salvar progresso:', error));
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e5ddd5] to-[#f0f0f0]">
      {/* Header */}
      <header className="bg-[#075e54] text-white shadow-lg sticky top-0 z-40">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
                alt="WhatsApp Logo"
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <h1 className="text-xl font-bold">Centro de Aprendizagem</h1>
                <p className="text-xs text-white/70">Bem-vindo, {profile?.display_name || user?.email}!</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-white/80">
                <span className="font-semibold">{profile?.reputation_points || 0}</span> pts
              </div>
              <div className="text-sm text-white/80">
                Nível {profile?.level || 1}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Barra de Busca e Filtros */}
      <div className="bg-white border-b sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Busca */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar cursos ou aulas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none"
              />
            </div>
            
            {/* Filtros */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Filter size={18} />
                <span>Filtros</span>
              </button>
              
              {/* Alternar Visualização */}
              <button
                onClick={() => setActiveView(activeView === 'grid' ? 'list' : 'grid')}
                className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                {activeView === 'grid' ? <Video size={18} /> : <BookOpen size={18} />}
                <span>{activeView === 'grid' ? 'Lista' : 'Grade'}</span>
              </button>
            </div>
          </div>
          
          {/* Painel de Filtros Expansível */}
          {showFilters && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nível</label>
                  <select
                    value={filterLevel}
                    onChange={(e) => setFilterLevel(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent"
                  >
                    <option value="all">Todos os níveis</option>
                    <option value="beginner">Básico</option>
                    <option value="intermediate">Intermediário</option>
                    <option value="advanced">Avançado</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Abas de Navegação */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('courses')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'courses'
                  ? 'border-[#25d366] text-[#25d366]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={18} />
                <span>Cursos</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('progress')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'progress'
                  ? 'border-[#25d366] text-[#25d366]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <TrendingUp size={18} />
                <span>Progresso</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('bookmarks')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'bookmarks'
                  ? 'border-[#25d366] text-[#25d366]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Bookmark size={18} />
                <span>Favoritos</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'courses' && (
          <div>
            {enrolledCourses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 bg-white rounded-xl shadow-lg">
                <div className="text-5xl mb-4">📚</div>
                <h3 className="text-xl font-semibold text-gray-900">Nenhum curso disponível no momento</h3>
                <p className="text-gray-600 mt-2 text-center max-w-md">
                  Assim que novos cursos forem publicados, eles aparecerão aqui. Volte mais tarde!
                </p>
              </div>
            ) : activeView === 'grid' ? (
              /* Visualização em Grade */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {enrolledCourses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition cursor-pointer"
                    onClick={() => setSelectedCourse(course.id)}
                  >
                    <div className="relative">
                      <img
                        src={resolveCourseThumbnail(course)}
                        alt={course.title}
                        className="w-full h-36 sm:h-44 object-cover"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                        NOVO
                      </div>
                    </div>
                    <div className="p-4 sm:p-6">
                      <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">{course.title}</h3>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">{course.description}</p>
                      
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Users size={16} />
                            <span>{course.students} alunos</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock size={16} />
                            <span>{course.duration}</span>
                          </div>
                        </div>
                        <div className="text-base sm:text-lg font-bold text-[#25d366]">{course.price}</div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                              className="bg-[#25d366] h-1.5 rounded-full transition-all duration-300"
                              style={{ width: `${currentCourseProgress}%` }}
                            ></div>
                          </div>
                          <span className="text-xs sm:text-sm text-gray-600 ml-2">{currentCourseProgress}%</span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const lessons = (course.modules || []).flatMap(m => m.lessons).filter(l => l.published);
                            const firstLessonId = lessons[0]?.id?.toString() || '';
                            handleLessonClick(course.id, firstLessonId);
                          }}
                          className="bg-[#25d366] text-white px-3 py-2 rounded-lg hover:bg-[#1fbd59] transition flex items-center gap-2"
                        >
                          <Play size={16} />
                          <span>Assistir Agora</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Visualização em Lista */
              <div className="space-y-3 sm:space-y-4">
                {enrolledCourses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-xl shadow-md p-4 sm:p-5 hover:shadow-lg transition cursor-pointer"
                    onClick={() => setSelectedCourse(course.id)}
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={resolveCourseThumbnail(course)}
                        alt={course.title}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover flex-shrink-0"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">{course.title}</h3>
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{course.description}</p>
                        
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Users size={16} />
                              <span>{course.students} alunos</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock size={16} />
                              <span>{course.duration}</span>
                            </div>
                          </div>
                          <div className="text-base sm:text-lg font-bold text-[#25d366]">{course.price}</div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                              <div
                                className="bg-[#25d366] h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${calculateCourseProgressSync(course.id)}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600 ml-2">{calculateCourseProgressSync(course.id)}%</span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const lessons = (course.modules || []).flatMap(m => m.lessons).filter(l => l.published);
                              const firstLessonId = lessons[0]?.id?.toString() || '';
                              handleLessonClick(course.id, firstLessonId);
                            }}
                            className="bg-[#25d366] text-white px-4 py-2 rounded-lg hover:bg-[#1fbd59] transition flex items-center gap-2"
                          >
                            <Play size={16} />
                            <span>Ver Aulas</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <TrendingUp size={28} className="text-[#25d366]" />
                Meu Progresso
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrolledCourses.map((course) => {
                  const stats = courseStats[course.id];
                  const progress = calculateCourseProgressSync(course.id);
                  
                  return (
                    <div key={course.id} className="bg-gray-50 rounded-lg p-6">
                      <h3 className="font-bold text-gray-900 mb-4">{course.title}</h3>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Progresso</span>
                          <span className="text-lg font-bold text-[#25d366]">{progress}%</span>
                        </div>
                        
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-[#25d366] h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          <div>
                            <span className="text-sm text-gray-600">Aulas Concluídas</span>
                            <span className="text-lg font-bold text-green-600">
                              {Math.round((progress / 100) * (courseLessons.length || 1))}/{courseLessons.length || 1}
                            </span>
                          </div>
                          <div>
                            <span className="text-sm text-gray-600">Tempo de Estudo</span>
                            <span className="text-lg font-bold text-blue-600">
                              {formatDuration(stats?.totalWatchTime || 0)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bookmarks' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <Bookmark size={28} className="text-[#25d366]" />
                Meus Favoritos
              </h2>
              
              {bookmarks.length === 0 ? (
                <div className="text-center py-12">
                  <Bookmark size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">Você ainda não tem aulas favoritadas</p>
                  <p className="text-sm text-gray-400">
                    Clique no ícone de favoritos enquanto assiste às aulas para adicioná-las aqui
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookmarks.map((bookmark) => {
                    const course = courses.find(c => c.id === bookmark.courseId);
                    const lesson = courseLessons.find(l => l.id.toString() === bookmark.lessonId);
                    
                    return (
                      <div key={bookmark.id} className="border rounded-lg p-4 hover:bg-gray-50 transition">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{lesson?.title}</h4>
                            <p className="text-sm text-gray-600">{course?.title}</p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Calendar size={14} />
                              <span>Salvo em {new Date(bookmark.timestamp).toLocaleDateString('pt-BR')}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedCourse(bookmark.courseId || '');
                                setSelectedLesson(bookmark.lessonId || '');
                                setShowVideoPlayer(true);
                                handleVideoSeek(bookmark.position || 0);
                              }}
                              className="flex items-center gap-1 text-[#25d366] hover:text-[#128c7e] text-sm font-medium"
                            >
                              <Play size={16} />
                              Continuar
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  await removeBookmark(bookmark.id || '');
                                  // Recarregar bookmarks
                                  const updatedBookmarks = await getBookmarks();
                                  // Não há estado setBookmarks, apenas atualiza o localStorage
                                } catch (error) {
                                  console.error('Erro ao remover bookmark:', error);
                                }
                              }}
                              className="text-red-500 hover:text-red-700 text-sm font-medium"
                            >
                              Remover
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Player de Vídeo */}
      {showVideoPlayer && selectedCourse && selectedLesson && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            <div className="flex flex-col h-full">
              {/* Header do Player */}
              <div className="bg-gray-900 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h3 className="font-bold">{selectedCourseData?.title}</h3>
                  <span className="text-sm text-gray-300">
                    {courseLessons.find(l => l.id.toString() === selectedLesson)?.title}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setShowVideoPlayer(false);
                    setSelectedCourse(null);
                    setSelectedLesson(null);
                  }}
                  className="text-gray-300 hover:text-white transition"
                >
                  <X size={24} />
                </button>
              </div>
              
              {/* Conteúdo do Vídeo */}
              <div className="flex-1 flex">
                {/* Lista de Aulas */}
                <div className="w-80 bg-gray-100 p-4 overflow-y-auto">
                  <h4 className="font-bold text-gray-900 mb-4">Aulas do Curso</h4>
                  <div className="space-y-2">
                    {courseLessons.map((lesson) => {
                      const isCompleted = studentProgress.some(
                        p => p.courseId === selectedCourse && p.lessonId === lesson.id.toString() && p.completed
                      );
                      const isCurrent = lesson.id.toString() === selectedLesson;
                      const isBookmarked = bookmarks.some(
                        b => b.courseId === selectedCourse && b.lessonId === selectedLesson
                      );
                      
                      return (
                        <div
                          key={lesson.id}
                          className={`p-3 rounded cursor-pointer transition ${
                            isCurrent
                              ? 'bg-[#25d366] text-white'
                              : 'bg-white hover:bg-gray-100'
                          }`}
                          onClick={() => handleLessonClick(selectedCourse || '', lesson.id.toString())}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className={`font-medium ${isCurrent ? 'text-white' : 'text-gray-900'}`}>
                                {lesson.title}
                              </p>
                              {lesson.duration && (
                                <p className={`text-sm ${isCurrent ? 'text-white/80' : 'text-gray-600'}`}>
                                  <Clock size={14} className="inline mr-1" />
                                  {lesson.duration}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {isCompleted && (
                                <CheckCircle size={16} className="text-green-500" />
                              )}
                              {isBookmarked && (
                                <Bookmark size={16} className="text-yellow-500" />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Player de Vídeo */}
                <div className="flex-1 bg-black flex flex-col">
                  <div className="relative flex-1">
                    {(() => {
                      const lessonObj: any = courseLessons.find(l => l.id.toString() === selectedLesson) || {};
                      if (lessonObj.embedHtml) {
                        return <EmbedHtmlPlayer html={lessonObj.embedHtml} className="w-full h-full" />;
                      }
                      const rawUrl = lessonObj.videoUrl || '';
                      const cleaned = getCleanVideoUrl(rawUrl);
                      if (isScreenrecUrl(cleaned)) {
                        return (
                          <iframe
                            src={getScreenrecEmbedUrl(cleaned)}
                            width="100%"
                            height="100%"
                            frameBorder={0}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                            allowFullScreen
                          />
                        );
                      }
                      return (
                        <Suspense fallback={<div className="text-white p-3">Carregando player...</div>}>
                        <ReactPlayer
                          ref={playerRef}
                          url={cleaned}
                          playing={isPlaying}
                          controls={false}
                          width="100%"
                          height="100%"
                          onProgress={onPlayerProgress}
                          onDuration={(d) => setDuration(d)}
                          onEnded={() => {
                            updateStudentProgress(selectedCourse || '', selectedLesson || '', {
                              moduleId: selectedModuleId || undefined,
                              completed: true,
                              watchTime: Math.floor(playerRef.current?.getDuration() || 0)
                            }).catch(error => console.error('Erro ao marcar como concluído:', error));
                            setIsPlaying(false);
                          }}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          config={{
                            youtube: {
                              playerVars: {
                                modestbranding: 1,
                                rel: 0,
                                controls: 0,
                                disablekb: 1
                              }
                            }
                          }}
                        />
                        </Suspense>
                      );
                    })()}
                    
                    {/* Controles Customizados */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-black p-4">
                      <div className="flex items-center justify-between mb-4">
                        <button
                          onClick={() => {
                            const prevLesson = courseLessons.findIndex(l => l.id.toString() === selectedLesson) - 1;
                            if (prevLesson >= 0) {
                              handleLessonClick(selectedCourse || '', courseLessons[prevLesson]?.id.toString() || '');
                            }
                          }}
                          className="text-white hover:text-gray-300 transition"
                        >
                          ◀
                        </button>
                        
                        <div className="flex items-center gap-4">
                          <button
                            onClick={togglePlayPause}
                            className="text-white hover:text-gray-300 transition"
                          >
                            {isPlaying ? '⏸' : '▶'}
                          </button>
                          
                          <div className="text-white text-sm">
                            {formatDuration(Math.floor(currentTime))} / {formatDuration(duration || 0)}
                          </div>
                          
                          <button
                            onClick={() => {
                              const nextLesson = courseLessons.findIndex(l => l.id.toString() === selectedLesson) + 1;
                              if (nextLesson < courseLessons.length) {
                                handleLessonClick(selectedCourse || '', courseLessons[nextLesson]?.id.toString() || '');
                              }
                            }}
                            className="text-white hover:text-gray-300 transition"
                          >
                            ▶
                          </button>
                        </div>
                        
                        <button
                          onClick={() => handleBookmark(selectedCourse || '', selectedLesson || '')}
                          className="text-white hover:text-yellow-400 transition"
                        >
                          {bookmarks.some(b => b.courseId === selectedCourse && b.lessonId === selectedLesson) ? '⭐' : '☆'}
                        </button>
                        
                        <button
                          onClick={() => setShowVideoPlayer(false)}
                          className="text-white hover:text-gray-300 transition"
                        >
                          ✕
                        </button>
                      </div>
                      
                      {/* Barra de Progresso */}
                      <div className="w-full bg-gray-600 rounded-full h-1">
                        <div
                          className="bg-[#25d366] h-1 rounded-full transition-all duration-300"
                          style={{ width: `${videoProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
  // Resolver thumbnail de curso: usa a do curso se válida; senão, tenta da primeira aula; senão, placeholder
  const isValidImageUrl = (url?: string) => {
    if (!url) return false;
    const u = url.trim();
    return (
      u.startsWith('http://') ||
      u.startsWith('https://') ||
      u.startsWith('blob:') ||
      u.startsWith('data:image/')
    );
  };
  const resolveCourseThumbnail = (course: SharedCourse) => {
    // 1) Prioriza thumbnail do curso (upload em "course-thumbnails")
    if (isValidImageUrl(course.thumbnail)) return course.thumbnail;

    // 2) Usa imagem de módulo definida pelo admin (app_settings ou coluna modules.image_url)
    const moduleImage = (course.modules || [])
      .map((m: any) => (m?.image || '').trim())
      .find((img: string) => isValidImageUrl(img));
    if (moduleImage) return moduleImage as string;

    // 3) Fallback: thumbnail do YouTube da primeira aula publicada com vídeo
    const firstVideoUrl = (course.modules || [])
      .flatMap((m: any) => m.lessons || [])
      .filter((l: any) => l.published && !!l.videoUrl)[0]?.videoUrl || '';
    const ytThumb = getYouTubeThumbnail(firstVideoUrl);
    if (isValidImageUrl(ytThumb)) return ytThumb;

    // 4) Último fallback: placeholder estático
    return 'https://via.placeholder.com/800x400?text=Curso';
  };