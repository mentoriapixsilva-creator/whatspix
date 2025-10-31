import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, BookmarkPlus, BookmarkMinus, ArrowLeft, ArrowRight, Clock, Users, Award, Star } from 'lucide-react';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import { 
  getStudentProgress, 
  updateStudentProgress, 
  getBookmarks, 
  addBookmark, 
  removeBookmark, 
  calculateCourseProgress,
  getStudentProgressSync,
  getBookmarksSync,
  calculateCourseProgressSync,
  StudentProgress,
  Bookmark
} from '../services/learningService';
import { getCleanVideoUrl, getYouTubeThumbnail, formatDuration } from '../services/learningService';

const MembersAreaPage: React.FC = () => {
  const [courses, setCourses] = useState<SharedCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedLesson, setSelectedLesson] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [studentProgress, setStudentProgress] = useState<StudentProgress[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const videoRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setCourses(coursesData);
        
        // Carregar dados do usuário
        const progress = await getStudentProgress();
        const userBookmarks = await getBookmarks();
        setStudentProgress(progress);
        setBookmarks(userBookmarks);
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        
        // Fallback para versões síncronas
        const coursesData = await loadSharedCourses();
        setCourses(coursesData);
        setStudentProgress(getStudentProgressSync());
        setBookmarks(getBookmarksSync());
      }
    };
    
    loadData();
  }, []);

  const currentCourseProgress = selectedCourse ? calculateCourseProgressSync(selectedCourse) : 0;

  // Filtrar cursos do aluno
  const enrolledCourses = courses.filter(course => {
    // Em um sistema real, verificaria se o aluno está inscrito
    return true; // Por enquanto, todos os cursos estão disponíveis
  });

  // Obter aulas do curso selecionado
  const selectedCourseData = courses.find(c => c.id === selectedCourse);
  const courseLessons = selectedCourseData?.modules?.flatMap(module => module.lessons) || [];

  // Progresso do curso atual
  const currentCourseProgress = selectedCourse ? calculateCourseProgress(selectedCourse) : 0;
  const currentCourseStats = selectedCourse ? courseStats[selectedCourse] : null;

  // Controle de vídeo
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const handleVideoProgress = () => {
      if (videoRef.current && selectedLesson) {
        const progress = (videoRef.current.currentTime / videoRef.current.duration) * 100;
        setVideoProgress(progress);
        
        // Salvar progresso a cada 10 segundos
        if (Math.floor(videoRef.current.currentTime) % 10 === 0) {
          updateStudentProgress(selectedCourse, selectedLesson, {
            watchTime: Math.floor(videoRef.current.currentTime)
          }).catch(error => console.error('Erro ao salvar progresso:', error));
        }
      }
    };

    const video = videoRef.current;
    if (video) {
      video.addEventListener('timeupdate', handleVideoProgress);
      video.addEventListener('ended', () => {
        updateStudentProgress(selectedCourse, selectedLesson, {
          completed: true,
          watchTime: Math.floor(video.duration)
        }).catch(error => console.error('Erro ao marcar como concluído:', error));
        setIsPlaying(false);
      });
      video.addEventListener('play', () => setIsPlaying(true));
      video.addEventListener('pause', () => setIsPlaying(false));
    }

    return () => {
      if (video) {
        video.removeEventListener('timeupdate', handleVideoProgress);
        video.removeEventListener('ended', () => {});
        video.removeEventListener('play', () => {});
        video.removeEventListener('pause', () => {});
      }
    };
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
        await updateStudentProgress(courseId, lessonId, {});
      } catch (error) {
        console.error('Erro ao marcar aula como iniciada:', error);
      }
    }
  };

  const handleBookmark = async (courseId: string, lessonId: string) => {
    const lesson = courseLessons.find(l => l.id.toString() === lessonId);
    if (lesson && videoRef.current) {
      try {
        await addBookmark(courseId, lessonId, videoRef.current.currentTime);
        // Recarregar bookmarks
        const updatedBookmarks = await getBookmarks();
        setBookmarks(updatedBookmarks);
      } catch (error) {
        console.error('Erro ao adicionar bookmark:', error);
      }
    }
  };

  const handleVideoSeek = (position: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = position;
    }
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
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
                <h1 className="text-xl font-bold">Área de Membros</h1>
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
                <span>Meus Cursos</span>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition cursor-pointer"
                onClick={() => setSelectedCourse(course.id)}
              >
                <div className="relative">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                    NOVO
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{course.title}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{course.description}</p>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Users size={16} />
                        <span>{course.students} alunos</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={16} />
                        <span>{course.duration}</span>
                      </div>
                    </div>
                    <div className="text-lg font-bold text-[#25d366]">{course.price}</div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-[#25d366] h-2 rounded-full transition-all duration-300"
                          style={{ width: `${currentCourseProgress}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-600 ml-2">{currentCourseProgress}%</span>
                    </div>
                    <CheckCircle size={20} className="text-green-500" />
                  </div>
                </div>
              </div>
            ))}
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
                              {formatDuration(stats.totalWatchTime)}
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
                                setSelectedCourse(bookmark.courseId);
                                setSelectedLesson(bookmark.lessonId);
                                setShowVideoPlayer(true);
                                handleVideoSeek(bookmark.position);
                              }}
                              className="flex items-center gap-1 text-[#25d366] hover:text-[#128c7e] text-sm font-medium"
                            >
                              <Play size={16} />
                              Continuar
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  await removeBookmark(bookmark.id);
                                  // Recarregar bookmarks
                                  const updatedBookmarks = await getBookmarks();
                                  setBookmarks(updatedBookmarks);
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
                  ✕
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
                      
                      return (
                        <div
                          key={lesson.id}
                          className={`p-3 rounded cursor-pointer transition ${
                            isCurrent
                              ? 'bg-[#25d366] text-white'
                              : 'bg-white hover:bg-gray-100'
                          }`}
                          onClick={() => handleLessonClick(selectedCourse, lesson.id.toString())}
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
                            {isCompleted && (
                              <CheckCircle size={16} className="text-green-500" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Player de Vídeo */}
                <div className="flex-1 bg-black flex flex-col">
                  <div className="relative flex-1">
                    <video
                      ref={videoRef}
                      className="w-full h-full"
                      src={getCleanVideoUrl(courseLessons.find(l => l.id.toString() === selectedLesson)?.videoUrl || '')}
                      controls={false}
                      autoPlay
                    />
                    
                    {/* Controles Customizados */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-black p-4">
                      <div className="flex items-center justify-between mb-4">
                        <button
                          onClick={() => {
                            const prevLesson = courseLessons.findIndex(l => l.id.toString() === selectedLesson) - 1;
                            if (prevLesson >= 0) {
                              handleLessonClick(selectedCourse, courseLessons[prevLesson].id.toString());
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
                            {formatDuration(Math.floor(videoProgress * (videoRef.current?.duration || 0) / 100))} / {formatDuration(videoRef.current?.duration || 0)}
                          </div>
                          
                          <button
                            onClick={() => {
                              const nextLesson = courseLessons.findIndex(l => l.id.toString() === selectedLesson) + 1;
                              if (nextLesson < courseLessons.length) {
                                handleLessonClick(selectedCourse, courseLessons[nextLesson].id.toString());
                              }
                            }}
                            className="text-white hover:text-gray-300 transition"
                          >
                            ▶
                          </button>
                        </div>
                        
                        <button
                          onClick={() => handleBookmark(selectedCourse, selectedLesson)}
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