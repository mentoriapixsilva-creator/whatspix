import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, 
  GraduationCap, 
  Tag, 
  Bot, 
  ShoppingCart, 
  TrendingUp, 
  DollarSign, 
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Eye,
  BarChart3,
  Settings,
  LogOut,
  Home,
  Activity,
  Clock,
  Star
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { loadSharedCourses, SharedCourse } from '../../services/dataService';

export const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [courses, setCourses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setCourses(coursesData || []);
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  // Calcular aulas sem vídeo (nem link direto nem embed)
  const lessonsWithoutVideoCount = courses.reduce((accCourses, c) => {
    const modules = c.modules || [];
    const countInCourse = modules.reduce((accModules, m: any) => {
      const lessons = m.lessons || [];
      const withoutVideo = lessons.filter((l: any) => {
        const v = (l.videoUrl || '').trim();
        const hasEmbed = !!l.embedHtml && String(l.embedHtml).trim().length > 0;
        return !v && !hasEmbed;
      }).length;
      return accModules + withoutVideo;
    }, 0);
    return accCourses + countInCourse;
  }, 0);

  const stats = [
    {
      title: 'Total de Alunos',
      value: '0',
      change: '',
      icon: Users,
      color: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Aulas Sem Vídeo',
      value: lessonsWithoutVideoCount.toString(),
      change: '',
      icon: BookOpen,
      color: 'from-red-500 to-red-600'
    },
    {
      title: 'Vendas do Mês',
      value: 'R$ 0',
      change: '',
      icon: DollarSign,
      color: 'from-purple-500 to-purple-600'
    },
    {
      title: 'Taxa de Conversão',
      value: '0%',
      change: '+0.3%',
      icon: TrendingUp,
      color: 'from-orange-500 to-orange-600'
    }
  ];

  const recentActivities: Array<{ id: number; type: string; title: string; description: string; time: string; icon: any }> = [];

  const quickActions = [
    {
      title: 'Adicionar Curso',
      description: 'Criar novo curso com módulos e aulas',
      icon: Plus,
      color: 'bg-green-500',
      href: '/admin/courses'
    },
    {
      title: 'Gerenciar Alunos',
      description: 'Ver e gerenciar todos os alunos',
      icon: Users,
      color: 'bg-blue-500',
      href: '/admin/students'
    },
    {
      title: 'Configurar Bot',
      description: 'Personalizar respostas do bot',
      icon: Bot,
      color: 'bg-purple-500',
      href: '/admin/bot'
    },
    {
      title: 'Ver Relatórios',
      description: 'Analisar métricas e desempenho',
      icon: BarChart3,
      color: 'bg-orange-500',
      href: '/admin/analytics'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Painel Administrativo</h1>
            <p className="text-white/90">Bem-vindo de volta, {profile?.display_name || 'Admin'}!</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium transition"
            >
              <Home size={18} />
              Voltar ao Site
            </button>
            <button className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium transition">
              <Settings size={18} />
              Configurações
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards (compact premium) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-md bg-gradient-to-br ${stat.color} text-white`}>
                  <Icon size={20} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-gray-600 text-sm">{stat.title}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Ações Rápidas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickActions.map((action, index) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={index}
                    to={action.href}
                    className="group p-6 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all cursor-pointer"
                  >
                    <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-2">{action.title}</h3>
                    <p className="text-sm text-gray-600">{action.description}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Atividades Recentes</h2>
          <div className="space-y-4">
            {recentActivities.map((activity) => {
              const Icon = activity.icon;
              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon size={18} className="text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{activity.title}</p>
                    <p className="text-xs text-gray-600 truncate">{activity.description}</p>
                    <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                  </div>
                </div>
              );
            })}
            {recentActivities.length === 0 && (
              <div className="text-center py-6 text-gray-500">Nenhuma atividade recente</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Courses */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Aulas Recentes</h2>
          <Link
            to="/admin/courses"
            className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1"
          >
            Ver todos
            <Eye size={16} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Curso</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Instrutor</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Alunos</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Avaliação</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {courses.slice(0, 5).map((course) => (
                <tr key={course.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-6">
                    <div>
                      <p className="font-medium text-gray-900">{course.title}</p>
                      <p className="text-sm text-gray-600">{course.level}</p>
                    </div>
                  </td>
                  <td className="py-3 px-6 text-sm text-gray-700">{course.instructor}</td>
                  <td className="py-3 px-6 text-sm text-gray-700">{course.students}</td>
                  <td className="py-3 px-6 text-sm text-gray-700">{course.rating}</td>
                  <td className="py-3 px-6">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      course.published 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {course.published ? 'Publicado' : 'Rascunho'}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-2">
                      <button className="text-blue-600 hover:text-blue-800">
                        <Edit size={16} />
                      </button>
                      <button className="text-red-600 hover:text-red-800">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};