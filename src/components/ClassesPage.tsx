import { GraduationCap, Play, Clock, User, Star, BookOpen, ChevronRight, CheckCircle, Lock, X, Bookmark as BookmarkIcon, Volume2, VolumeX, Maximize, Minimize, FileText, Download } from 'lucide-react';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import { useNavigate, useParams } from 'react-router-dom';
import { updateStudentProgress, getStudentProgressSync, getBookmarks, formatDuration, getYouTubeThumbnail, isScreenrecUrl, getScreenrecEmbedUrl, getCleanVideoUrl, getLessonProgress, type Bookmark as LessonBookmark } from '../services/learningService';
import { useProgressService } from '../services/progressService';
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import ConfirmModal from './ConfirmModal';
const ReactPlayer = lazy(() => import('react-player'));
import EmbedHtmlPlayer from './EmbedHtmlPlayer';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../services/realtimeService';
import ModuleCoverImage from './ModuleCoverImage';

export const ClassesPage = () => {
  const navigate = useNavigate();
  const { courseId, moduleId } = useParams<{ courseId?: string; moduleId?: string }>();
  const { profile, user } = useAuth();
  const progressService = useProgressService();
  const realtime = useRealtime();
  const [classes, setClasses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<SharedCourse | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [currentSourceUrl, setCurrentSourceUrl] = useState<string>('');
  const [availableQualities, setAvailableQualities] = useState<Array<{ label: string; url: string }>>([]);
  const [availableSubtitles, setAvailableSubtitles] = useState<Array<{ kind: 'subtitles'; src: string; srcLang?: string; default?: boolean; label?: string }>>([]);
  const [selectedQuality, setSelectedQuality] = useState<string>('');
  const [progressVersion, setProgressVersion] = useState(0);
  const playerRef = useRef<any>(null);
  const [modalState, setModalState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setClasses(coursesData || []);
        // Sincronizar seleção com URL (curso e módulo)
        if (courseId) {
          const foundCourse = (coursesData || []).find(c => c.id === courseId) || null;
          setSelectedCourse(foundCourse);
          if (moduleId && foundCourse) {
            const mid = Number(moduleId);
            setSelectedModuleId(mid);
            setExpandedModules(new Set([mid]));
          }
        }
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  // Recarregar cursos quando o Admin atualizar (evento global)
  useEffect(() => {
    const handleCoursesUpdated = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setClasses(coursesData || []);
        // Preservar curso/módulo/aula selecionados, se existirem
        if (selectedCourse?.id) {
          const found = (coursesData || []).find(c => c.id === selectedCourse.id) || null;
          setSelectedCourse(found);
        }
        if (selectedModuleId && selectedCourse?.id) {
          // Garantir que o módulo ainda exista e manter expandido
          const exists = (coursesData || []).find(c => c.id === selectedCourse.id)?.modules?.some(m => m.id === selectedModuleId);
          if (exists) {
            setExpandedModules(prev => new Set([...(prev || new Set()), selectedModuleId!]));
          }
        }
      } catch (err) {
        console.error('Erro ao atualizar cursos (evento):', err);
      }
    };
    window.addEventListener('coursesUpdated', handleCoursesUpdated);
    return () => window.removeEventListener('coursesUpdated', handleCoursesUpdated);
  }, [selectedCourse?.id, selectedModuleId]);

  // Configurar sincronização em tempo real do progresso
  useEffect(() => {
    if (!user?.id) return;

    let realtimeChannelId: string | null = null;

    const setupRealtimeSync = () => {
      // Inscrever-se a atualizações de progresso do usuário
      realtimeChannelId = realtime.subscribeToUserProgress(user.id, (payload) => {
        console.log('📡 Progresso atualizado em tempo real:', payload);
        
        // Atualizar a versão do progresso para forçar re-render
        setProgressVersion(prev => prev + 1);
        
        // Se a aula atualizada é a atual, mostrar feedback
        if (payload.new?.lesson_id === selectedLessonId) {
          if (payload.new?.completed) {
            setModalState({
              open: true,
              title: 'Progresso Sincronizado',
              message: '✅ Seu progresso foi sincronizado com sucesso!',
              onConfirm: () => setModalState(prev => ({ ...prev, open: false }))
            });
          }
        }
      });

      // Inscrever-se a eventos de conclusão de aula
      realtime.subscribeToEvent('lesson_completed', (payload) => {
        console.log('🎉 Aula concluída (evento):', payload);
        setProgressVersion(prev => prev + 1);
      });
    };

    setupRealtimeSync();

    // Cleanup ao desmontar
    return () => {
      if (realtimeChannelId) {
        realtime.unsubscribe(realtimeChannelId);
      }
    };
  }, [user?.id, selectedLessonId, realtime]);

  // Fallback/timeout para ScreenRec: se o player não ficar pronto em ~12s, sinaliza erro
  useEffect(() => {
    if (!showVideoPlayer || !selectedCourse || !selectedLessonId) return;
    const baseUrl = (currentSourceUrl || selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons.find(l => l.id.toString() === selectedLessonId)?.videoUrl || '');
    const cleaned = getCleanVideoUrl(baseUrl);
    if (isScreenrecUrl(cleaned)) {
      setPlayerError(null);
      setIsPlayerReady(false);
      const t = setTimeout(() => {
        if (!isPlayerReady) {
          console.warn('⏰ Timeout ao carregar ScreenRec');
          setPlayerError('Tempo excedido ao carregar o player. Tente novamente ou use o fallback.');
        }
      }, 12000);
      return () => clearTimeout(t);
    }
  }, [showVideoPlayer, selectedCourse, selectedLessonId, selectedModuleId, currentSourceUrl, isPlayerReady]);

  const toggleModule = (moduleId: number) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
    setSelectedModuleId(moduleId);
    if (selectedCourse) {
      navigate(`/membros/curso/${selectedCourse.id}/modulo/${moduleId}`);
    }
  };

  const isImageLike = (value: string | undefined) => {
    if (!value) return false;
    const v = value.trim().toLowerCase();
    if (v.startsWith('data:image/')) return true;
    if (v.startsWith('http') || v.startsWith('blob:')) {
      return /(\.png|\.jpg|\.jpeg|\.gif|\.webp|\.svg)(\?.*)?$/.test(v);
    }
    return false;
  };

  // Resolver a imagem do módulo: prioridade absoluta para a capa enviada pelo admin.
  // Sem fallback de YouTube: se não houver capa, não exibe imagem.
  const resolveModuleImage = (module: any): { kind: 'img' | 'none'; value?: string } => {
    // Prioridade 1: image_url (acessível aos alunos)
    const imageUrl: string = (module?.image_url || '').trim();
    if (imageUrl) {
      const isUrl = imageUrl.startsWith('http') || imageUrl.startsWith('blob:') || imageUrl.startsWith('data:image/');
      if (isUrl) {
        console.log(`[DEBUG] resolveModuleImage: usando image_url: ${imageUrl}`);
        return { kind: 'img', value: imageUrl };
      }
    }
    
    // Prioridade 2: image (pode estar em app_settings, restrito a admin)
    const val: string = (module?.image || '').trim();
    if (val) {
      const isUrl = val.startsWith('http') || val.startsWith('blob:') || val.startsWith('data:image/');
      if (isUrl) {
        console.log(`[DEBUG] resolveModuleImage: usando image (app_settings): ${val}`);
        return { kind: 'img', value: val };
      }
      // Se não for URL válida, não exibir emoji/texto
      return { kind: 'none' };
    }
    // Sem imagem: usar apenas o fundo em gradiente, sem emoji
    return { kind: 'none' };
  };

  // Extrair fontes por qualidade das materiais da aula (nome contendo 1080p, 720p, etc.)
  const extractQualitiesFromMaterials = (lesson: any): Array<{ label: string; url: string }> => {
    const mats = lesson?.materials || [];
    const q: Array<{ label: string; url: string }> = [];
    mats.forEach((m: any) => {
      const name = (m?.name || '').toLowerCase();
      const url = m?.url || '';
      if (!url) return;
      // Aceitar apenas URLs de vídeo comuns
      const isVideo = /(\.mp4|\.webm|\.m3u8|\.mov)(\?.*)?$/i.test(url);
      if (!isVideo) return;
      if (name.includes('1080')) q.push({ label: '1080p', url });
      else if (name.includes('720')) q.push({ label: '720p', url });
      else if (name.includes('480')) q.push({ label: '480p', url });
      else if (name.includes('360')) q.push({ label: '360p', url });
    });
    return q;
  };

  // Extrair legendas .vtt dos materiais
  const extractSubtitlesFromMaterials = (lesson: any): Array<{ kind: 'subtitles'; src: string; srcLang?: string; default?: boolean; label?: string }> => {
    const mats = lesson?.materials || [];
    const tracks: Array<{ kind: 'subtitles'; src: string; srcLang?: string; default?: boolean; label?: string }> = [];
    mats.forEach((m: any) => {
      const url = m?.url || '';
      const name = (m?.name || '').toLowerCase();
      if (!url || !url.toLowerCase().endsWith('.vtt')) return;
      let lang: string | undefined = undefined;
      if (name.includes('pt')) lang = 'pt-BR';
      else if (name.includes('en')) lang = 'en';
      tracks.push({ kind: 'subtitles', src: url, srcLang: lang, label: m?.name || 'Legendas', default: false });
    });
    return tracks;
  };

  // Progresso via ReactPlayer
  const handlePlayerProgress = (state: { played: number; playedSeconds: number }) => {
    setVideoProgress((state.played || 0) * 100);
    setCurrentTime(state.playedSeconds || 0);
    // Obter duração do vídeo através do playerRef
    if (playerRef.current) {
      try {
        const dur = playerRef.current.getDuration();
        if (dur && dur > 0) {
          setDuration(dur);
        }
      } catch (e) {
        // Ignorar se ainda não estiver disponível
      }
    }
    if (selectedLessonId && selectedCourse && selectedModuleId) {
      // Persistir a cada ~10s
      if (Math.floor(state.playedSeconds) % 10 === 0) {
        try {
          updateStudentProgress(selectedCourse.id, selectedLessonId, {
            moduleId: selectedModuleId,
            watchTime: Math.floor(state.playedSeconds)
          });
        } catch (error) {
          console.error('Erro ao salvar progresso:', error);
        }
      }
    }
  };

  // Volume/Mute controlado pelo ReactPlayer via props

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const pos = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    playerRef.current?.seekTo(pos, 'fraction');
  };

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    if (val > 0 && isMuted) setIsMuted(false);
  };

  const toggleFullscreen = () => {
    const container = document.getElementById('video-container');
    if (!container) return;
    if (!document.fullscreenElement) {
      // Solicita fullscreen e garante que o wrapper ocupe toda a tela
      container.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const studentProgress = getStudentProgressSync() || [];
  const [bookmarks, setBookmarks] = useState<LessonBookmark[]>([]);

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

  const handleLessonClick = async (course: SharedCourse, lesson: any, moduleId: number) => {
    if (!lesson.published) return;
    
    // Verificar se há URL de vídeo OU EMBED HTML
    const baseUrl = lesson.videoUrl || '';
    const hasEmbed = !!lesson.embedHtml;
    if (!baseUrl && !hasEmbed) {
      console.error('Aula sem URL de vídeo:', lesson);
      setModalState({
        open: true,
        title: 'Aula sem URL',
        message: 'Esta aula não possui URL de vídeo configurada.',
        onConfirm: () => setModalState(prev => ({ ...prev, open: false }))
      });
      return;
    }
    
    console.log('🔄 Iniciando abertura da aula...');
    console.log('📋 Aula:', lesson.title);
    console.log('🔗 URL:', baseUrl);
    
    // Carregar progresso salvo da aula (usar sempre o ID do Supabase quando disponível)
    const lessonKey = String((lesson as any)._supabaseId || lesson.id);
    const lessonStatus = getLessonStatus(course.id, lessonKey);
    const savedProgress = studentProgress.find(p => 
      p.courseId === course.id && p.lessonId === lessonKey
    );
    
    setSelectedCourse(course);
    setSelectedLessonId(lessonKey);
    setSelectedModuleId(moduleId);
    setShowVideoPlayer(true);
    setVideoProgress(0);
    setIsPlaying(false); // Não iniciar automaticamente - aguardar usuário clicar em play
    setIsPlayerReady(false);
    setPlayerError(null);

    // Fonte principal e alternativas de qualidade/legendas
    const qualities = extractQualitiesFromMaterials(lesson);
    const subs = extractSubtitlesFromMaterials(lesson);
    setAvailableQualities(qualities);
    setSelectedQuality(qualities.length ? qualities[0].label : '');
    setCurrentSourceUrl(qualities.length ? qualities[0].url : baseUrl);
    setAvailableSubtitles(subs);
    
    // Se há progresso salvo e não está concluída, perguntar se quer retomar
    if (savedProgress && savedProgress.watchTime > 30 && !savedProgress.completed) {
      const resumeTime = savedProgress.watchTime;
      const resumeMinutes = Math.floor(resumeTime / 60);
      const resumeSeconds = resumeTime % 60;
      
      setModalState({
        open: true,
        title: 'Retomar Aula',
        message: `Você parou esta aula em ${resumeMinutes}:${resumeSeconds.toString().padStart(2, '0')}. Deseja continuar de onde parou?`,
        onConfirm: () => {
          // Retomar do ponto salvo
          setTimeout(() => {
            if (playerRef.current) {
              playerRef.current.seekTo(resumeTime, 'seconds');
              setCurrentTime(resumeTime);
            }
          }, 1000); // Aguardar player carregar
          setModalState(prev => ({ ...prev, open: false }));
        }
      });
    }
    
    console.log('Abrindo aula:', lesson.title, 'URL:', baseUrl || (hasEmbed ? '[EMBED]' : ''));
    
    // Atualizar progresso para marcar como "visualizada"
    try {
      const supaLessonId = (lesson as any)._supabaseId || lesson.id.toString();
      await progressService.updateLessonProgress(
        supaLessonId,
        course.id,
        moduleId.toString(),
        {
          percentage: savedProgress?.completed ? 100 : 0,
          completed: savedProgress?.completed || false,
          watchTimeSeconds: savedProgress?.watchTime || 0,
          lastPositionSeconds: savedProgress?.watchTime || 0,
        }
      );
    } catch (error) {
      console.log('Fallback para localStorage:', error);
    }
    
    updateStudentProgress(course.id, lessonKey || '', { 
      moduleId,
      lastViewedAt: new Date().toISOString()
    });
  };

  // Função para determinar o status da aula
  const getLessonStatus = (courseId: string, lessonId: string) => {
    const progress = studentProgress.find(p => 
      p.courseId === courseId && p.lessonId === lessonId
    );
    
    if (!progress) {
      return { status: 'not_started', progress: 0, icon: null, color: 'text-gray-400' };
    }
    
    if (progress.completed) {
      return { 
        status: 'completed', 
        progress: 100, 
        icon: <CheckCircle size={16} className="text-green-400" />, 
        color: 'text-green-400' 
      };
    }
    
    if (progress.watchTime && progress.watchTime > 30) { // Mais de 30 segundos assistidos
      const progressPercent = Math.min((progress.watchTime / (progress.duration || 1)) * 100, 95);
      return { 
        status: 'in_progress', 
        progress: progressPercent, 
        icon: <Play size={16} className="text-yellow-400" />, 
        color: 'text-yellow-400' 
      };
    }
    
    return { status: 'not_started', progress: 0, icon: null, color: 'text-gray-400' };
  };

  const markCurrentLessonCompleted = async () => {
    try {
      if (!selectedCourse || !selectedLessonId || !selectedModuleId) return;

      // Confirmar antes de marcar como concluída
      setModalState({
        open: true,
        title: 'Confirmar Conclusão',
        message: 'Tem certeza que deseja marcar esta aula como concluída? Esta ação registrará seu progresso.',
        onConfirm: async () => {
          try {
            // Usar o progressService para marcar como concluída
            // Usar o id da aula do Supabase quando disponível para persistência
            const supaLessonId = (selectedCourse.modules || [])
              .find(m => m.id === selectedModuleId)?.lessons?.
              find(l => l.id.toString() === selectedLessonId)?.['_supabaseId'] || selectedLessonId;
            const success = await progressService.markLessonCompleted(
              supaLessonId,
              selectedCourse.id,
              selectedModuleId.toString(),
              Math.floor(currentTime || 0)
            );

            // Sempre atualizar progresso local para feedback imediato
              // Também atualizar via learningService para compatibilidade
              await updateStudentProgress(selectedCourse.id, selectedLessonId, {
                moduleId: selectedModuleId,
                completed: true,
                watchTime: Math.floor(currentTime || 0),
                completedAt: new Date().toISOString()
              });
            if (success) {
              setProgressVersion((v) => v + 1);
              
              // Feedback visual de sucesso
              setModalState({
                open: true,
                title: 'Aula Concluída!',
                message: '✅ Parabéns! Você concluiu esta aula com sucesso. Seu progresso foi salvo.',
                onConfirm: () => setModalState(prev => ({ ...prev, open: false }))
              });
            } else {
              throw new Error('Falha ao salvar no backend');
            }
          } catch (error) {
            console.error('Erro ao marcar aula como concluída:', error);
            
            // Fallback para localStorage apenas
            await updateStudentProgress(selectedCourse.id, selectedLessonId, {
              moduleId: selectedModuleId,
              completed: true,
              watchTime: Math.floor(currentTime || 0),
              completedAt: new Date().toISOString()
            });

            setProgressVersion((v) => v + 1);
            
            setModalState({
              open: true,
              title: 'Aula Concluída',
              message: '⚠️ Aula marcada como concluída (salvo localmente). Verifique sua conexão para sincronização completa.',
              onConfirm: () => setModalState(prev => ({ ...prev, open: false }))
            });
          }
          
          setModalState(prev => ({ ...prev, open: false }));
        }
      });
    } catch (e) {
      console.error('Erro ao marcar aula como concluída:', e);
      setModalState({
        open: true,
        title: 'Erro',
        message: 'Ocorreu um erro ao tentar marcar a aula como concluída. Tente novamente.',
        onConfirm: () => setModalState(prev => ({ ...prev, open: false }))
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  // Renderizar o player de vídeo como overlay fixo sempre que necessário
  const renderVideoPlayer = () => {
    if (!showVideoPlayer || !selectedCourse || !selectedLessonId) return null;
    
    return (
      <div className="fixed inset-0 bg-black z-50 flex flex-col">
        {/* Header fixo no topo */}
        <div className="bg-gray-900 text-white px-6 py-4 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-4">
            <h3 className="font-bold text-lg">{selectedCourse.title}</h3>
            <span className="text-sm text-gray-300">
              {selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons?.find(l => l.id.toString() === selectedLessonId)?.title}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-xs text-gray-400">{profile?.display_name || user?.email || 'Aluno'}</span>
            <button
              onClick={() => {
                const lessons = (selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons || []).filter((l: any) => l.published);
                const idx = lessons.findIndex(l => l.id.toString() === selectedLessonId) + 1;
                if (idx < lessons.length) handleLessonClick(selectedCourse, lessons[idx], selectedModuleId || 0);
              }}
              className="text-white bg-[#25d366] hover:bg-[#1ebe57] text-sm px-3 py-1 rounded"
            >
              Próxima aula
            </button>
            {(() => {
              const status = getLessonStatus(selectedCourse.id, selectedLessonId!);
              const isCompleted = status.status === 'completed';
              return (
                <button
                  onClick={markCurrentLessonCompleted}
                  disabled={isCompleted}
                  className={`text-white text-sm px-3 py-1 rounded flex items-center gap-1 ${
                    isCompleted
                      ? 'bg-green-700 cursor-not-allowed opacity-70'
                      : 'bg-gray-800 hover:bg-gray-700'
                  }`}
                >
                  <CheckCircle size={16} /> {isCompleted ? 'Concluída' : 'Concluir'}
                </button>
              );
            })()}
            <button
              onClick={() => {
                // Fechar player mantendo o módulo selecionado
                setShowVideoPlayer(false);
                setSelectedLessonId(null);
                setExpandedModules(new Set());
              }}
              className="text-gray-300 hover:text-white transition p-2 hover:bg-gray-800 rounded"
            >
              <X size={24} />
            </button>
          </div>
        </div>
        {/* Conteúdo principal - mobile-first: empilhar e scroll suave */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Sidebar lateral colapsável */}
          <div className="w-full md:w-80 bg-gray-900 border-r md:border-gray-800 overflow-y-auto scroll-smooth max-h-[50vh] md:max-h-none">
            <div className="p-4">
              {(() => {
                const currentModule = selectedCourse.modules?.find(m => m.id === selectedModuleId);
                const publishedLessons = currentModule?.lessons?.filter(l => l.published) || [];
                const completedLessons = publishedLessons.filter(lesson => {
                  const key = String((lesson as any)._supabaseId || lesson.id);
                  const status = getLessonStatus(selectedCourse.id, key);
                  return status.status === 'completed';
                });
                const inProgressLessons = publishedLessons.filter(lesson => {
                  const key = String((lesson as any)._supabaseId || lesson.id);
                  const status = getLessonStatus(selectedCourse.id, key);
                  return status.status === 'in_progress';
                });
                
                const moduleProgress = publishedLessons.length > 0 
                  ? (completedLessons.length / publishedLessons.length) * 100 
                  : 0;
                
                return (
                  <div className="mb-6">
                    <h4 className="font-bold text-white mb-2">{currentModule?.title || 'Aulas do Módulo'}</h4>
                    
                    {/* Barra de progresso do módulo */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-gray-300">Progresso do Módulo</span>
                        <span className="text-sm text-white font-medium">{Math.round(moduleProgress)}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${moduleProgress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-gray-400 mt-1">
                        <span>✅ {completedLessons.length} concluídas</span>
                        <span>📖 {inProgressLessons.length} em andamento</span>
                        <span>📚 {publishedLessons.length} total</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
              
              <div className="space-y-2">
                {(selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons || []).filter((l: any) => l.published).map((lesson) => {
                    const key = String((lesson as any)._supabaseId || lesson.id);
                    const isCurrent = key === selectedLessonId;
                    const lessonStatus = getLessonStatus(selectedCourse.id, key);
                    const isBookmarked = bookmarks.some(b => b.courseId === selectedCourse.id && b.lessonId === key);
                    
                    return (
                      <div
                        key={lesson.id}
                        className={`p-3 md:p-3.5 rounded cursor-pointer transition relative overflow-hidden ${
                          isCurrent ? 'bg-[#25d366] text-white' : 'bg-gray-800 hover:bg-gray-700 text-white'
                        }`}
                        onClick={() => handleLessonClick(selectedCourse, lesson, selectedModuleId || 0)}
                        role="button"
                        tabIndex={0}
                      >
                        {/* Barra de progresso de fundo */}
                        {lessonStatus.progress > 0 && (
                          <div 
                            className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-transparent"
                            style={{ width: `${lessonStatus.progress}%` }}
                          />
                        )}
                        
                        <div className="flex items-center justify-between relative z-10">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              {lessonStatus.icon}
                              <p className={`font-medium text-sm md:text-base ${isCurrent ? 'text-white' : 'text-white'}`}>
                                {lesson.title}
                              </p>
                            </div>
                            
                            {lesson.duration && (
                              <p className={`text-xs md:text-sm ${isCurrent ? 'text-white/80' : 'text-gray-400'}`}>
                                <Clock size={14} className="inline mr-1" />
                                {lesson.duration}
                              </p>
                            )}
                            
                            {/* Status da aula */}
                            <div className="flex items-center gap-2 mt-1">
                              <p className={`text-[11px] md:text-xs ${lessonStatus.color}`}>
                                {lessonStatus.status === 'completed' && '✅ Concluída'}
                                {lessonStatus.status === 'in_progress' && `📖 Em andamento (${Math.round(lessonStatus.progress)}%)`}
                                {lessonStatus.status === 'not_started' && '⭕ Não iniciada'}
                              </p>
                              
                              {lesson.published && (
                                <span className={`text-[11px] md:text-xs px-2 py-0.5 rounded-full ${
                                  isCurrent ? 'bg-white/20 text-white' : 'bg-green-500/20 text-green-400'
                                }`}>
                                  Disponível
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {isBookmarked && (
                              <BookmarkIcon size={16} className={isCurrent ? 'text-white' : 'text-yellow-400'} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
          {/* Player de vídeo - ocupa todo o espaço restante */}
          <div className="flex-1 bg-black flex flex-col min-w-0" id="video-container">
            <div className="relative flex-1 w-full h-full">
                  {/* Indicadores de loading e erro */}
                  {(() => {
                    // Quando a aula é um EMBED, o próprio EmbedHtmlPlayer já exibe seu spinner.
                    // Para evitar sobreposição, escondemos este overlay global.
                    const lessonEmbed = selectedCourse?.modules
                      ?.find(m => m.id === selectedModuleId)
                      ?.lessons.find(l => l.id.toString() === selectedLessonId)?.embedHtml;
                    const hasEmbed = !!lessonEmbed;
                    if (!hasEmbed && !isPlayerReady && !playerError) {
                      return (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-10">
                          <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366] mx-auto mb-2"></div>
                            <p className="text-white text-sm">Carregando vídeo...</p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {playerError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10">
                      <div className="bg-white/95 text-gray-900 px-4 py-3 rounded shadow text-center">
                        <p className="font-medium">Ocorreu um erro ao carregar o vídeo.</p>
                        <p className="text-sm mb-3">Tente novamente ou use o fallback abaixo.</p>
                        {(() => {
                          const fallbackRaw = currentSourceUrl || selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons.find(l => l.id.toString() === selectedLessonId)?.videoUrl || '';
                          const fallbackClean = getCleanVideoUrl(fallbackRaw);
                          const href = fallbackClean || fallbackRaw || '#';
                          return (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block bg-black text-white px-3 py-2 rounded hover:bg-gray-800 transition"
                            >
                              Abrir vídeo em nova aba
                            </a>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                  {(() => {
                    const lessonObj: any = selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons.find(l => l.id.toString() === selectedLessonId) || {};
                    // Suporte a EMBED HTML tem prioridade
                    if (lessonObj.embedHtml) {
                      return <EmbedHtmlPlayer html={lessonObj.embedHtml} className="w-full h-full" />;
                    }

                    const baseUrl = currentSourceUrl || lessonObj.videoUrl || '';

                    if (!baseUrl) {
                      return (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10">
                          <div className="bg-white/95 text-gray-900 px-4 py-3 rounded shadow">
                            <p className="font-bold mb-2">URL de vídeo não encontrada</p>
                            <p className="text-sm">Esta aula não possui uma URL de vídeo configurada.</p>
                          </div>
                        </div>
                      );
                    }

                    console.log('Carregando vídeo com URL:', baseUrl);

                    const cleanedUrl = getCleanVideoUrl(baseUrl);
                    const isScreen = isScreenrecUrl(cleanedUrl);

                    if (isScreen) {
                      const embed = getScreenrecEmbedUrl(cleanedUrl);
                      console.log('Usando iframe ScreenRec:', embed);
                      return (
                        <iframe
                          src={embed}
                          width="100%"
                          height="100%"
                          frameBorder={0}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          onLoad={() => {
                            console.log('✅ IFRAME ScreenRec carregado');
                            setIsPlayerReady(true);
                            setPlayerError(null);
                          }}
                          onError={() => {
                            console.error('❌ Erro ao carregar iframe ScreenRec');
                            setPlayerError('Falha ao carregar o player do ScreenRec.');
                            setIsPlayerReady(false);
                          }}
                        />
                      );
                    }

                    // Para YouTube: extrair ID e usar iframe direto (mais confiável)
                    const isYouTubeUrl = baseUrl.includes('youtube.com/watch?v=') || baseUrl.includes('youtu.be/') || baseUrl.includes('youtube.com/embed/');
                    let videoId = '';
                    if (baseUrl.includes('youtube.com/watch?v=')) {
                      videoId = baseUrl.split('v=')[1]?.split('&')[0] || '';
                    } else if (baseUrl.includes('youtu.be/')) {
                      videoId = baseUrl.split('youtu.be/')[1]?.split('?')[0] || '';
                    } else if (baseUrl.includes('youtube.com/embed/')) {
                      videoId = baseUrl.split('embed/')[1]?.split('?')[0] || '';
                    }

                    if (videoId) {
                      console.log('🎥 Detectado YouTube, ID:', videoId);
                      console.log('✅ Usando iframe nativo do YouTube (mais confiável)');

                      // Usar iframe do YouTube diretamente - mais simples e confiável
                      // O YouTube já tem seus próprios controles nativos
                      return (
                        <iframe
                          key={`youtube-${selectedLessonId}-${videoId}`}
                          width="100%"
                          height="100%"
                          src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&controls=1&autoplay=0`}
                          frameBorder={0}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          style={{ border: 'none' }}
                          title="YouTube video player"
                          onLoad={() => {
                            console.log('✅✅✅ IFRAME DO YOUTUBE CARREGADO COM SUCESSO!');
                            setIsPlayerReady(true);
                            setPlayerError(null);
                          }}
                        />
                      );
                    }

                    // EMBED já foi tratado acima

                    // Para outros tipos (ScreenRec, arquivos, etc), usar ReactPlayer
                    let finalUrl = baseUrl.trim();
                    console.log('URL final passada ao ReactPlayer (não-YouTube):', finalUrl);

                    return (
                      <Suspense fallback={<div className="text-white p-3">Carregando player...</div>}>
                      <ReactPlayer
                        key={`player-${selectedLessonId}-${finalUrl}`}
                        ref={playerRef}
                        url={finalUrl}
                        playing={isPlaying}
                        controls={true}
                        width="100%"
                        height="100%"
                        volume={volume}
                        muted={isMuted}
                        onProgress={handlePlayerProgress}
                        onBuffer={() => {
                          console.log('⏳ Buffering...');
                          setIsPlayerReady(false);
                        }}
                        onBufferEnd={() => {
                          console.log('✅ Buffer concluído');
                          setIsPlayerReady(true);
                          setPlayerError(null);
                        }}
                        onEnded={() => {
                          console.log('🎬 Vídeo terminado');
                          setIsPlaying(false);
                        }}
                        onReady={() => {
                          console.log('✅✅✅ PLAYER PRONTO! URL:', finalUrl);
                          setIsPlayerReady(true);
                          setPlayerError(null);
                          setTimeout(() => {
                            if (playerRef.current) {
                              try {
                                const dur = playerRef.current.getDuration();
                                console.log('📹 Duração obtida:', dur);
                                if (dur && dur > 0) {
                                  setDuration(dur);
                                }
                              } catch (e) {
                                console.error('Erro ao obter duração:', e);
                              }
                            }
                          }, 1000);
                        }}
                        onPlay={() => {
                          console.log('▶️ Play clicado');
                          setIsPlaying(true);
                        }}
                        onPause={() => {
                          console.log('⏸️ Pause clicado');
                          setIsPlaying(false);
                        }}
                        onError={(error: any) => {
                          console.error('❌❌❌ ERRO NO PLAYER:', error);
                          console.error('URL que causou erro:', finalUrl);
                          setPlayerError('Erro ao reproduzir o vídeo.');
                          setIsPlayerReady(false);
                          setIsPlaying(false);
                        }}
                        config={{
                          youtube: {
                            playerVars: {
                              rel: 0,
                              modestbranding: 1,
                              controls: 1,
                              iv_load_policy: 3,
                              enablejsapi: 1
                            } as any
                          }
                        }}
                        />
                      </Suspense>
                    );
                  })()}
                  {/* Controles customizados - ocultos para YouTube (usa controles nativos) */}
                  {(() => {
                    const lessonObj: any = selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons.find(l => l.id.toString() === selectedLessonId) || {};
                    const baseUrl = currentSourceUrl || lessonObj.videoUrl || '';
                    const hasEmbed = !!lessonObj.embedHtml;
                    const isYoutube = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/.test(baseUrl);
                    // Para YouTube ou EMBED, não mostrar controles customizados
                    if (isYoutube || hasEmbed) {
                      return null;
                    }
                    return (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-black p-4">
                        <div className="flex items-center justify-between mb-4">
                          <button className="text-white hover:text-gray-300 transition" onClick={() => {
                            const lessons = (selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons || []);
                            const idx = lessons.findIndex(l => l.id.toString() === selectedLessonId) - 1;
                            if (idx >= 0) handleLessonClick(selectedCourse, lessons[idx], selectedModuleId || 0);
                          }}>◀</button>
                          <div className="flex items-center gap-4">
                            {/* Qualidade (para fontes de arquivo) */}
                            {availableQualities.length > 0 && (
                              <select
                                aria-label="Qualidade do vídeo"
                                className="bg-black/50 text-white text-sm px-2 py-1 rounded"
                                value={selectedQuality}
                                onChange={(e) => {
                                  const newQ = e.target.value;
                                  setSelectedQuality(newQ);
                                  const found = availableQualities.find(q => q.label === newQ);
                                  if (found) setCurrentSourceUrl(found.url);
                                }}
                              >
                                {availableQualities.map(q => (
                                  <option key={q.label} value={q.label}>{q.label}</option>
                                ))}
                              </select>
                            )}
                            {/* Legendas */}
                            {availableSubtitles.length > 0 && (
                              <select
                                aria-label="Legendas"
                                className="bg-black/50 text-white text-sm px-2 py-1 rounded"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAvailableSubtitles(prev => prev.map(t => ({ ...t, default: (t.label === val) })));
                                }}
                              >
                                <option value="">Sem legendas</option>
                                {availableSubtitles.map(t => (
                                  <option key={t.src} value={t.label || t.src}>{t.label || t.src}</option>
                                ))}
                              </select>
                            )}
                            {/* Botão play/pause - apenas para arquivos locais, YouTube usa controles nativos */}
                            {(() => {
                              const baseUrl = currentSourceUrl || selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons.find(l => l.id.toString() === selectedLessonId)?.videoUrl || '';
                              const isYoutube = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/.test(baseUrl);
                              // Para YouTube, não mostrar botão - usar controles nativos do YouTube
                              if (isYoutube) {
                                return null;
                              }
                              return (
                                <button className="text-white hover:text-gray-300 transition" onClick={() => setIsPlaying((prev) => !prev)}>
                                  {isPlaying ? '⏸' : '▶'}
                                </button>
                              );
                            })()}
                            <div className="text-white text-sm min-w-[140px] text-center">
                              {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(duration))}
                            </div>
                            <button className="text-white hover:text-gray-300 transition" onClick={toggleMute}>
                              {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={isMuted ? 0 : volume}
                              onChange={(e) => handleVolumeChange(Number(e.target.value))}
                              className="w-24 accent-[#25d366]"
                            />
                            <button className="text-white hover:text-gray-300 transition" onClick={toggleFullscreen}>
                              {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
                            </button>
                            <button className="text-white hover:text-gray-300 transition" onClick={() => {
                              const lessons = (selectedCourse.modules?.find(m => m.id === selectedModuleId)?.lessons || []);
                              const idx = lessons.findIndex(l => l.id.toString() === selectedLessonId) + 1;
                              if (idx < lessons.length) handleLessonClick(selectedCourse, lessons[idx], selectedModuleId || 0);
                            }}>▶</button>
                          </div>
                          <button
                            className="text-white hover:text-gray-300 transition"
                            onClick={() => {
                              // Fechar player e evitar reexpansão automática do módulo
                              setShowVideoPlayer(false);
                              setExpandedModules(new Set());
                            }}
                          >
                            ✕
                          </button>
                        </div>
                        <div className="w-full bg-gray-600/60 rounded-full h-2 cursor-pointer" onClick={handleSeek}>
                          <div className="bg-[#25d366] h-2 rounded-full transition-all duration-300" style={{ width: `${videoProgress}%` }}></div>
                        </div>
                      </div>
                    );
                  })()}
              </div>
              {/* Metadados e Materiais da Aula */}
              {(() => {
                const lessonObj: any = selectedCourse?.modules
                  ?.find(m => m.id === selectedModuleId)
                  ?.lessons.find(l => l.id.toString() === selectedLessonId) || {};
                const mats: Array<{ id: number; name: string; url: string }> = lessonObj.materials || [];
                return (
                  <div className="bg-gray-900 text-white border-t border-gray-800 p-4">
                    <div className="mb-2">
                      <h4 className="text-lg font-semibold">{lessonObj.title || 'Aula'}</h4>
                      {lessonObj.description && (
                        <p className="text-sm text-gray-300">{lessonObj.description}</p>
                      )}
                    </div>
                    <div>
                      <h5 className="text-sm font-semibold mb-2 flex items-center gap-2"><FileText size={16} className="text-[#25d366]" /> Materiais da aula</h5>
                      {mats.length === 0 ? (
                        <p className="text-xs text-gray-400">Nenhum material anexado.</p>
                      ) : (
                        <ul className="space-y-2">
                          {mats.map((m) => {
                            const normalizeExternalUrl = (url: string) => {
                              const u = (url || '').trim();
                              if (!u) return '#';
                              if (/^(https?:\/\/|mailto:|tel:|blob:|data:)/i.test(u)) return u;
                              return `https://${u}`;
                            };
                            const safeUrl = normalizeExternalUrl(m.url);
                            return (
                              <li key={m.id} className="flex items-center justify-between bg-gray-800 rounded px-3 py-2">
                                <span className="text-sm truncate mr-3">{m.name || m.url}</span>
                                <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-[#25d366] hover:text-[#1ebe57] flex items-center gap-1 text-sm">
                                  <Download size={16} /> Abrir
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
          </div>
    );
  };

  if (selectedCourse && !showVideoPlayer) {
    return (
      <>
        <div className="space-y-6">
          {/* Header do Módulo com capa desfocada */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <button
              onClick={() => { setSelectedCourse(null); setSelectedModuleId(null); setExpandedModules(new Set()); navigate('/membros'); }}
              className="flex items-center gap-2 text-[#075e54] hover:text-[#128c7e] mb-4 transition"
            >
              <ChevronRight size={20} className="rotate-180" />
              Voltar para Cursos
            </button>
            {(() => {
              const currentModule = selectedCourse.modules?.find(m => m.id === (selectedModuleId ?? selectedCourse.modules?.[0]?.id));
              return (
                <>
                  <div className="mb-4 rounded-xl overflow-hidden relative h-40">
                    <ModuleCoverImage
                      module={currentModule || { id: 'unknown', name: selectedCourse.title }}
                      className="absolute inset-0 w-full h-full object-cover blur-md scale-105"
                      backdrop
                    />
                    <div className="absolute inset-0 bg-black/30" />
                    <div className="absolute left-4 bottom-3">
                      <h2 className="text-2xl font-bold text-white drop-shadow-md">{currentModule?.name || selectedCourse.title}</h2>
                      {(() => {
                        const title = (currentModule?.title || '').trim();
                        const name = (currentModule?.name || '').trim();
                        return title && title.toLowerCase() !== name.toLowerCase() ? (
                          <p className="text-white/90 text-sm">{title}</p>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Módulos e Aulas */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <BookOpen size={22} className="text-[#25d366]" />
              Conteúdo do Módulo
            </h3>
            
            <div className="space-y-4">
              {(() => {
                const modulesToDisplay = selectedModuleId != null
                  ? (selectedCourse.modules || []).filter(m => m.id === selectedModuleId)
                  : (selectedCourse.modules || []);
                return modulesToDisplay.map((module) => (
                <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* Header do Módulo */}
                  <div
                    className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                    onClick={() => {
                      const single = (module.lessons || []).filter((l: any) => l.published);
                      if (single.length === 1) {
                        // Estamos na visão do curso selecionado; usar sempre o curso atual
                        if (selectedCourse) {
                          navigate(`/membros/curso/${selectedCourse.id}/modulo/${module.id}`);
                          handleLessonClick(selectedCourse, single[0], module.id);
                        }
                      } else {
                        toggleModule(module.id);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-2xl overflow-hidden text-white">
                        <ModuleCoverImage module={module} className="w-full h-full object-cover" />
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
                  {expandedModules.has(module.id) && (module.lessons.filter((l: any) => l.published).length > 1) && (
                    <div className="border-t border-gray-200">
                      {(module.lessons || []).filter((l: any) => l.published).map((lesson, index) => (
                        <div
                          key={lesson.id}
                          className={`flex items-center justify-between p-4 hover:bg-gray-50 transition cursor-pointer ${
                            index !== module.lessons.length - 1 ? 'border-b border-gray-100' : ''
                          }`}
                          onClick={() => {
                            if (selectedCourse) {
                              handleLessonClick(selectedCourse, lesson, module.id);
                            }
                          }}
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
                            </div>
                          </div>
                          <div className="flex items-center gap-2"></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                ));
              })()}
            </div>
          </div>
        </div>
        {renderVideoPlayer()}
      </>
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

      {/* Se houver mais de um curso, exibir seleção de cursos */}
      {classes.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {classes.map((classItem) => (
            <div
              key={classItem.id}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition cursor-pointer"
              onClick={() => setSelectedCourse(classItem)}
            >
              <div className="relative">
                <img src={classItem.thumbnail} alt={classItem.title} className="w-full h-48 object-cover" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{classItem.title}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{classItem.description}</p>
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
      )}

      {/* Estado vazio quando não há cursos */}
      {classes.length === 0 && (
        <div className="bg-white rounded-xl shadow-lg p-8 text-center text-gray-600">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <BookOpen size={24} className="text-gray-400" />
          </div>
          <p className="mb-2 font-medium">Nenhum curso disponível no momento</p>
          <p className="text-sm">Assim que um curso for publicado, ele aparecerá aqui.</p>
        </div>
      )}

      {/* Lista de Módulos (cards com imagem ocupando 50%) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.flatMap(course => (course.modules || []).map(module => ({ course, module }))).map(({ course, module }) => {
          const publishedLessons = module.lessons.filter(l => l.published);
          const lessonsCount = publishedLessons.length;

          const onAccess = () => {
            // Abrir curso correto e expandir o módulo para mostrar lista de aulas
            setSelectedCourse(course);
            setExpandedModules(new Set([module.id]));
            setSelectedModuleId(module.id);
            navigate(`/membros/curso/${course.id}/modulo/${module.id}`);
            // NÃO abrir aula diretamente - sempre mostrar lista primeiro
          };

          return (
            <div
              key={`${course.id}-${module.id}`}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition cursor-pointer"
              onClick={onAccess}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2">
                {/* Lado da imagem ocupa 50% */}
                <div className="min-h-[180px] sm:min-h-[220px] bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center overflow-hidden">
                  <ModuleCoverImage module={module} className="w-full h-full object-cover" />
                </div>
                {/* Conteúdo do card */}
                <div className="p-6 flex flex-col gap-4 justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{module.name}</h3>
                    <p className="text-sm text-gray-600 line-clamp-3">{module.description || module.title}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAccess();
                    }}
                    disabled={lessonsCount === 0}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#25d366] text-white px-4 py-2 rounded-lg hover:bg-[#1ebe57] transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play size={18} />
                    Acessar
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Modal de aviso/erro */}
      <ConfirmModal
        open={modalState.open}
        title={modalState.title}
        message={modalState.message}
        onConfirm={modalState.onConfirm}
        onCancel={() => setModalState(prev => ({ ...prev, open: false }))}
        confirmLabel="OK"
        cancelLabel="Fechar"
      />
      {renderVideoPlayer()}
    </div>
  );
};