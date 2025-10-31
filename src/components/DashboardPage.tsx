import { LayoutDashboard, GraduationCap, Sparkles, TrendingUp, Users, MessageSquare, Calendar, ArrowRight, Play, Heart, Megaphone, Settings, BookOpen, Clock, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { loadSharedCourses, SharedCourse } from '../services/dataService';
import { useState, useEffect } from 'react';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [classes, setClasses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadCourses = async () => {
      console.log('📚 Carregando cursos para o dashboard...');
      try {
        // Adicionar timeout para evitar loading infinito
        const coursesPromise = loadSharedCourses();
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout ao carregar cursos')), 8000)
        );
        
        const coursesData = await Promise.race([coursesPromise, timeoutPromise]) as SharedCourse[];
        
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

    return () => {
      isMounted = false;
    };
  }, []);
  
  // Verificar se é admin - IMPLEMENTAÇÃO SEGURA BASEADA EM PERFIL
  const isAdmin = (profile?.level ?? 0) >= 10; // Nível 10+ é admin

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  // Dados mock para demonstração
  const latestClasses = classes.slice(0, 3).map((course, index) => ({
    id: course.id,
    title: course.title,
    instructor: course.instructor,
    duration: course.duration,
    level: course.level,
    students: course.students,
    thumbnail: '🎓',
    isNew: index < 2,
    progress: Math.floor(Math.random() * 100), // Progresso mock
    lastLesson: `Aula ${Math.floor(Math.random() * 5) + 1}`,
  }));

  const newClasses = classes.slice(0, 4).map((course, index) => ({
    id: course.id,
    title: course.title,
    instructor: course.instructor,
    duration: course.duration,
    level: course.level,
    students: course.students,
    thumbnail: '🆕',
    addedDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR'),
  }));

  const featuredPosts = [
    {
      id: 1,
      title: 'Como usar o BotPro para aumentar suas vendas',
      author: 'Gil WhatsPix',
      likes: 45,
      comments: 12,
      category: 'Bot',
      thumbnail: '🤖'
    },
    {
      id: 2,
      title: 'Estratégias de Copywriting para WhatsApp',
      author: 'Maria Silva',
      likes: 38,
      comments: 8,
      category: 'Marketing',
      thumbnail: '✍️'
    },
    {
      id: 3,
      title: 'Funil de Vendas: Do lead ao cliente',
      author: 'João Santos',
      likes: 52,
      comments: 15,
      category: 'Vendas',
      thumbnail: '💰'
    }
  ];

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

      {/* Últimas Aulas - Para Continuar Assistindo */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <GraduationCap size={22} className="text-[#25d366]" />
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
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latestClasses.map((classItem) => (
            <div
              key={classItem.id}
              className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition cursor-pointer"
              onClick={() => navigate('/membros')}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-3xl">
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
                  <p className="text-sm text-gray-600 mb-2">{classItem.instructor}</p>
                  
                  {/* Barra de Progresso */}
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                      <span>Progresso</span>
                      <span>{classItem.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-[#25d366] h-2 rounded-full transition-all duration-300"
                        style={{ width: `${classItem.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Play size={12} />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Novidades - Últimas Aulas Adicionadas */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Sparkles size={22} className="text-[#25d366]" />
            Novidades - Últimas Aulas Adicionadas
          </h3>
          <div className="space-y-4">
            {newClasses.map((classItem) => (
              <div
                key={classItem.id}
                className="flex items-start gap-3 p-4 rounded-lg border border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
                onClick={() => navigate('/membros')}
              >
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-[#25d366] to-[#128c7e] rounded-lg flex items-center justify-center text-2xl">
                  {classItem.thumbnail}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-gray-900 text-sm mb-1 truncate">{classItem.title}</h4>
                  <p className="text-xs text-gray-600 mb-2">{classItem.instructor}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Adicionado em {classItem.addedDate}</span>
                    <span className="text-xs font-medium text-[#075e54]">{classItem.level}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Posts em Destaque do Admin */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <TrendingUp size={22} className="text-[#25d366]" />
            Posts em Destaque
          </h3>
          <div className="space-y-4">
            {featuredPosts.map((post) => (
              <div
                key={post.id}
                className="p-4 rounded-lg border-2 border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-xl">
                    {post.thumbnail}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{post.title}</h4>
                    <p className="text-xs text-gray-600 mb-2">por {post.author}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Heart size={12} className="text-red-500" />
                        {post.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare size={12} />
                        {post.comments}
                      </span>
                      <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{post.category}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-2">Pronto para continuar aprendendo?</h3>
            <p className="text-white/90">
              Explore as aulas, participe das novidades e veja os posts em destaque!
            </p>
          </div>
          <Link
            to="/membros"
            className="bg-white text-[#075e54] px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition whitespace-nowrap"
          >
            Ver Aulas
          </Link>
        </div>
      </div>
    </div>
  );
};