import { LayoutDashboard, GraduationCap, Sparkles, TrendingUp, Users, MessageSquare, Calendar, ArrowRight, Play, Heart, Megaphone, Settings, BookOpen, Clock, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import { lessonsService, modulesService, coursesService } from '../services/supabaseService';
import { useRealtime } from '../services/realtimeService';
import { useState, useEffect } from 'react';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [classes, setClasses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentLessons, setRecentLessons] = useState<Array<{ id: string; title: string; addedDate: string; courseTitle?: string; level?: string }>>([]);

  useEffect(() => {
    let isMounted = true;
    // Helper simples de debounce
    const debounce = (fn: (...args: any[]) => void, delay = 500) => {
      let timer: any;
      return (...args: any[]) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    };
    const loadCourses = async () => {
      console.log('📚 Carregando cursos para o dashboard...');
      try {
        const coursesData = await loadSharedCourses();
        
        if (isMounted) {
          console.log(`✅ ${coursesData?.length || 0} cursos carregados com sucesso`);
          setClasses(coursesData || []);
        }
      } catch (error) {
        console.error('❌ Erro ao carregar cursos:', error);
        if (isMounted) {
          setClasses([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadCourses();

    // Carregar aulas recentes reais
    const loadRecentLessons = async () => {
      try {
        const lessons = await lessonsService.getRecentLessons(6);
        const enriched: Array<{ id: string; title: string; addedDate: string; courseTitle?: string; level?: string }> = [];
        for (const l of lessons || []) {
          // Descobrir curso via módulo
          let courseTitle: string | undefined = undefined;
          let level: string | undefined = undefined;
          try {
            const module = await modulesService.getById((l as any).module_id);
            if (module?.course_id) {
              const { data: course } = await coursesService.getCourseById(module.course_id);
              courseTitle = (course as any)?.title;
              level = (course as any)?.level;
            }
          } catch {}
          enriched.push({
            id: String((l as any).id),
            title: (l as any).title || 'Aula',
            addedDate: ((l as any).created_at || new Date().toISOString()).split('T')[0],
            courseTitle,
            level,
          });
        }
        setRecentLessons(enriched);
      } catch (error) {
        console.error('Erro ao carregar aulas recentes:', error);
        setRecentLessons([]);
      }
    };

    // Versão com debounce para evitar excesso de recarregamentos
    const debouncedLoadRecentLessons = debounce(() => { loadRecentLessons(); }, 600);
    loadRecentLessons();

    // Assinar atualizações de aulas para refletir novas entradas/edições em tempo real
    const { subscribeToLessonUpdates, unsubscribe } = useRealtime();
    const channelName = subscribeToLessonUpdates(() => {
      // Recarrega últimas aulas quando houver INSERT/UPDATE em 'lessons' com debounce
      debouncedLoadRecentLessons();
    });

    return () => {
      isMounted = false;
      unsubscribe(channelName);
    };
  }, []);
  
  // Verificar se é admin em produção
  const isAdmin = (profile?.level ?? 0) >= 10;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  // Dados mock para demonstração
  const latestClasses = classes.slice(0, 3).map((course) => ({
    id: course.id,
    title: course.title,
    instructor: course.instructor,
    duration: course.duration,
    level: course.level,
    students: course.students,
    thumbnail: '🎓',
    isNew: false,
    progress: 0,
    lastLesson: '—',
  }));

  const newClasses = recentLessons.map((l) => ({
    id: l.id,
    title: l.title,
    instructor: l.courseTitle || 'Sistema',
    duration: '',
    level: l.level || 'Básico',
    students: 0,
    thumbnail: '🆕',
    addedDate: l.addedDate,
  }));

  const featuredPosts: Array<{
    id: number;
    title: string;
    author: string;
    likes: number;
    comments: number;
    category: string;
    thumbnail: string;
  }> = [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 mb-2">
            <LayoutDashboard size={32} />
            <h2 className="text-3xl font-bold">Dashboard da Comunidade</h2>
          </div>
          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium transition"
            >
              <Settings size={18} />
              Painel Admin
            </button>
          )}
        </div>
        <p className="text-white/90 text-lg">
          Tudo que está acontecendo na Gil WhatsPix 🚀
        </p>
      </div>

      {/* Aviso para Admin quando não há cursos publicados */}
      {isAdmin && latestClasses.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-900 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Megaphone className="text-yellow-600" size={20} />
              <div>
                <h3 className="font-semibold">Nenhum curso publicado ainda</h3>
                <p className="text-sm text-yellow-800">Publique cursos para que apareçam aqui no dashboard dos membros.</p>
              </div>
            </div>
            <Link
              to="/admin/courses"
              className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition whitespace-nowrap"
            >
              Ir para Aulas
            </Link>
          </div>
        </div>
      )}

      {/* Últimas Aulas - Para Continuar Assistindo */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
            <GraduationCap size={20} className="text-[#25d366]" />
            Últimas Aulas - Continue Assistindo
          </h3>
          <Link
            to="/membros"
            className="text-[#075e54] hover:text-[#25d366] text-sm font-medium flex items-center gap-1 transition"
          >
            Ver todas
            <ArrowRight size={16} />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {latestClasses.length === 0 && (
            <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center text-gray-500 py-8">
              Nenhuma aula disponível no momento.
            </div>
          )}
          {latestClasses.map((classItem) => (
            <div
              key={classItem.id}
              className="bg-gray-50 rounded-xl p-4 hover:shadow-md transition cursor-pointer"
              onClick={() => navigate('/membros')}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-2xl">
                  {classItem.thumbnail}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-gray-900 truncate">{classItem.title}</h4>
                    {classItem.isNew && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">
                        <Sparkles size={12} />
                        NOVO
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 mb-2">{classItem.instructor}</p>
                  
                  {/* Barra de Progresso */}
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-[11px] text-gray-600 mb-1">
                      <span>Progresso</span>
                      <span>{classItem.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className="bg-[#25d366] h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${classItem.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span className="flex items-center gap-1">
                      <Play size={11} />
                      {classItem.lastLesson}
                    </span>
                    <span className="px-2 py-0.5 bg-gray-200 rounded">{classItem.level}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Novidades - Últimas Aulas Adicionadas */}
        <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
            <Sparkles size={20} className="text-[#25d366]" />
            Novidades - Últimas Aulas Adicionadas
          </h3>
          <div className="space-y-4">
            {newClasses.length === 0 && (
              <div className="text-center text-gray-500 py-4">Sem novidades por aqui ainda.</div>
            )}
            {newClasses.map((classItem) => (
              <div
                key={classItem.id}
                className="flex items-start gap-3 p-3 rounded-lg border border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
                onClick={() => navigate('/membros')}
              >
                <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-[#25d366] to-[#128c7e] rounded-lg flex items-center justify-center text-xl">
                  {classItem.thumbnail}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-gray-900 text-[13px] mb-1 truncate">{classItem.title}</h4>
                  <p className="text-[11px] text-gray-600 mb-2">{classItem.instructor}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-gray-500">{classItem.addedDate ? `Adicionado em ${classItem.addedDate}` : 'Adição recente'}</span>
                    <span className="text-[11px] font-medium text-[#075e54]">{classItem.level}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Posts em Destaque do Admin */}
        <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-[#25d366]" />
            Posts em Destaque
          </h3>
          <div className="space-y-4">
            {featuredPosts.length === 0 && (
              <div className="text-center text-gray-500 py-4">Nenhum post em destaque no momento.</div>
            )}
            {featuredPosts.map((post) => (
              <div
                key={post.id}
                className="p-3 rounded-lg border-2 border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-lg">
                    {post.thumbnail}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-[13px] mb-1 line-clamp-2">{post.title}</h4>
                    <p className="text-[11px] text-gray-600 mb-2">por {post.author}</p>
                    <div className="flex items-center gap-3 text-[11px] text-gray-500">
                      <span className="flex items-center gap-1">
                        <Heart size={11} className="text-red-500" />
                        {post.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare size={11} />
                        {post.comments}
                      </span>
                      <span className="px-2 py-0.5 bg-gray-100 rounded text-[11px]">{post.category}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-4 sm:p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg sm:text-xl font-bold mb-2">Pronto para continuar aprendendo?</h3>
            <p className="text-white/90">
              Explore as aulas, participe das novidades e veja os posts em destaque!
            </p>
          </div>
          <Link
            to="/membros"
            className="bg-white text-[#075e54] px-4 py-2.5 sm:px-6 sm:py-3 rounded-lg font-medium hover:bg-gray-100 transition whitespace-nowrap"
          >
            Ver Aulas
          </Link>
        </div>
      </div>
    </div>
  );
};