import { LayoutDashboard, GraduationCap, Sparkles, TrendingUp, Users, MessageSquare, Calendar, ArrowRight, Play, Heart, Megaphone, Settings, BookOpen } from 'lucide-react';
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

  const communityStats: any[] = [];

  const latestClasses = classes.slice(0, 3).map((course, index) => ({
    id: course.id,
    title: course.title,
    instructor: course.instructor,
    duration: course.duration,
    level: course.level,
    students: course.students,
    thumbnail: '🎓',
    isNew: index < 2,
  }));

  const communityNews: any[] = [];

  const trendingPosts: any[] = [];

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

      {/* Stats da Comunidade */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {communityStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition"
            >
              <div className={`h-2 bg-gradient-to-r ${stat.color}`}></div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color}`}>
                    <Icon size={24} className="text-white" />
                  </div>
                </div>
                <p className="text-gray-600 text-sm font-medium mb-1">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</p>
                <p className="text-xs text-gray-500">{stat.trend}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Últimas Aulas */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <GraduationCap size={22} className="text-[#25d366]" />
              Últimas Aulas
            </h3>
            <Link
              to="/classes"
              className="text-[#075e54] hover:text-[#25d366] text-sm font-medium flex items-center gap-1 transition"
            >
              Ver todas
              <ArrowRight size={16} />
            </Link>
          </div>
          
          <div className="space-y-4">
            {latestClasses.map((classItem) => (
              <div
                key={classItem.id}
                className="flex items-start gap-4 p-4 rounded-lg border-2 border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
              >
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-[#075e54] to-[#128c7e] rounded-lg flex items-center justify-center text-3xl">
                  {classItem.thumbnail}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-gray-900">{classItem.title}</h4>
                    {classItem.isNew && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">
                        <Sparkles size={12} />
                        NOVO
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{classItem.instructor}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Play size={12} />
                      {classItem.duration}
                    </span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">{classItem.level}</span>
                    <span className="flex items-center gap-1">
                      <Users size={12} />
                      {classItem.students} alunos
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Novidades da Comunidade */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Sparkles size={22} className="text-[#25d366]" />
            Novidades
          </h3>
          <div className="space-y-4">
            {communityNews.map((news) => {
              const Icon = news.icon;
              return (
                <div key={news.id} className="pb-4 border-b last:border-0">
                  <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-10 h-10 ${news.color} rounded-lg flex items-center justify-center`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 mb-1">{news.title}</p>
                      <p className="text-xs text-gray-600 mb-2">{news.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">{news.date}</span>
                        <span className="text-xs font-medium text-[#075e54]">{news.category}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Posts em Destaque */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp size={22} className="text-[#25d366]" />
            Posts em Destaque
          </h3>
          <Link
            to="/dashboard"
            className="text-[#075e54] hover:text-[#25d366] text-sm font-medium flex items-center gap-1 transition"
          >
            Ver dashboard
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trendingPosts.map((post, index) => (
            <div
              key={index}
              className="p-4 rounded-lg border-2 border-gray-100 hover:border-[#25d366] hover:bg-[#25d366]/5 transition cursor-pointer"
            >
              <h4 className="font-bold text-gray-900 text-sm mb-2 line-clamp-2">{post.title}</h4>
              <p className="text-xs text-gray-600 mb-3">por {post.author}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Heart size={12} className="text-red-500" />
                  {post.likes}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare size={12} />
                  {post.comments}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-2">Pronto para começar?</h3>
            <p className="text-white/90">
              Explore as aulas, participe do fórum e faça parte da comunidade!
            </p>
          </div>
          <Link
            to="/classes"
            className="bg-white text-[#075e54] px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition whitespace-nowrap"
          >
            Ver Aulas
          </Link>
        </div>
      </div>
    </div>
  );
};
