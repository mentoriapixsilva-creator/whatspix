import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, DollarSign, Eye, Calendar, Download, Filter, ArrowUp, ArrowDown, Activity, Target, Zap } from 'lucide-react';

interface AnalyticsData {
  views: number;
  newStudents: number;
  revenue: number;
  conversionRate: number;
  growth: {
    views: number;
    students: number;
    revenue: number;
    conversion: number;
  };
}

export const AdminAnalyticsPage = () => {
  const [timeRange, setTimeRange] = useState('7d');
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    views: 45234,
    newStudents: 1247,
    revenue: 89450,
    conversionRate: 4.8,
    growth: {
      views: 23,
      students: 12,
      revenue: 34,
      conversion: 0.5
    }
  });

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const stats = [
    {
      title: 'Visualizações',
      value: analyticsData.views.toLocaleString(),
      change: `+${analyticsData.growth.views}%`,
      icon: Eye,
      color: 'from-blue-500 to-blue-600',
      trend: 'up'
    },
    {
      title: 'Novos Alunos',
      value: analyticsData.newStudents.toLocaleString(),
      change: `+${analyticsData.growth.students}%`,
      icon: Users,
      color: 'from-green-500 to-green-600',
      trend: 'up'
    },
    {
      title: 'Receita',
      value: `R$ ${analyticsData.revenue.toLocaleString('pt-BR')}`,
      change: `+${analyticsData.growth.revenue}%`,
      icon: DollarSign,
      color: 'from-purple-500 to-purple-600',
      trend: 'up'
    },
    {
      title: 'Taxa de Conversão',
      value: `${analyticsData.conversionRate}%`,
      change: `+${analyticsData.growth.conversion}%`,
      icon: Target,
      color: 'from-orange-500 to-orange-600',
      trend: 'up'
    }
  ];

  const chartData = [
    { name: 'Seg', views: 4000, students: 240, revenue: 12000 },
    { name: 'Ter', views: 3000, students: 139, revenue: 8000 },
    { name: 'Qua', views: 2000, students: 380, revenue: 15000 },
    { name: 'Qui', views: 2780, students: 390, revenue: 18000 },
    { name: 'Sex', views: 1890, students: 480, revenue: 22000 },
    { name: 'Sáb', views: 2390, students: 380, revenue: 14000 },
    { name: 'Dom', views: 3490, students: 430, revenue: 16450 }
  ];

  const topCourses = [
    { name: 'WhatsApp Business API', students: 347, revenue: 68359, growth: 23 },
    { name: 'Copywriting para WhatsApp', students: 289, revenue: 56833, growth: 18 },
    { name: 'Funis de Vendas', students: 234, revenue: 45998, growth: 15 },
    { name: 'Automação com Bot', students: 198, revenue: 38922, growth: 12 },
    { name: 'Marketing Digital', students: 156, revenue: 30672, growth: 8 }
  ];

  const recentActivity = [
    { time: 'Há 2 horas', action: 'Novo aluno cadastrado', user: 'Maria Silva', value: '+R$ 197' },
    { time: 'Há 4 horas', action: 'Curso concluído', user: 'João Santos', value: '+R$ 297' },
    { time: 'Há 6 horas', action: 'Nova venda', user: 'Funil de Vendas', value: '+R$ 197' },
    { time: 'Há 8 horas', action: 'Novo aluno cadastrado', user: 'Ana Costa', value: '+R$ 397' }
  ];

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
          <h1 className="text-2xl font-bold text-gray-900">Analytics Premium</h1>
          <p className="text-gray-600">Visualize as métricas e desempenho detalhados da plataforma</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="1y">Último ano</option>
          </select>
          <button className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition">
            <Download size={16} />
            Exportar Relatório
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color} text-white`}>
                  <Icon size={24} />
                </div>
                <div className="flex items-center gap-1">
                  {stat.trend === 'up' ? (
                    <ArrowUp size={16} className="text-green-600" />
                  ) : (
                    <ArrowDown size={16} className="text-red-600" />
                  )}
                  <span className={`text-sm font-medium ${
                    stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stat.change}
                  </span>
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-gray-600 text-sm">{stat.title}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <BarChart3 size={20} />
            Crescimento Semanal
          </h2>
          <div className="h-64">
            <div className="flex items-end justify-between h-full gap-2">
              {chartData.map((data, index) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-gradient-to-t from-purple-600 to-purple-400 rounded-t-lg relative">
                    <div
                      className="bg-white rounded-t-lg transition-all duration-500"
                      style={{ height: `${(data.views / 4000) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-600">{data.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <DollarSign size={20} />
            Receita por Dia
          </h2>
          <div className="h-64">
            <div className="flex items-end justify-between h-full gap-2">
              {chartData.map((data, index) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-gradient-to-t from-green-600 to-green-400 rounded-t-lg relative">
                    <div
                      className="bg-white rounded-t-lg transition-all duration-500"
                      style={{ height: `${(data.revenue / 22000) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-600">{data.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Courses */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <TrendingUp size={20} />
          Top Cursos
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Curso</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Alunos</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Receita</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Crescimento</th>
              </tr>
            </thead>
            <tbody>
              {topCourses.map((course, index) => (
                <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                        <span className="text-purple-600 font-bold text-sm">{index + 1}</span>
                      </div>
                      <span className="font-medium text-gray-900">{course.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-6 text-sm text-gray-700">{course.students}</td>
                  <td className="py-3 px-6 text-sm font-medium text-gray-900">
                    R$ {course.revenue.toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-1">
                      <ArrowUp size={14} className="text-green-600" />
                      <span className="text-sm text-green-600">+{course.growth}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity and Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Activity size={20} />
            Atividade Recente
          </h2>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-gray-900">{activity.action}</p>
                  <p className="text-sm text-gray-600">{activity.user}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-green-600">{activity.value}</p>
                  <p className="text-xs text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Zap size={20} />
            Performance Metrics
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Taxa de Engajamento</p>
                <p className="text-sm text-gray-600">Interação dos usuários</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-purple-600">87%</p>
                <p className="text-xs text-green-600">+5%</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Tempo Médio na Plataforma</p>
                <p className="text-sm text-gray-600">Duração das sessões</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-600">24m</p>
                <p className="text-xs text-green-600">+12%</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Taxa de Retenção</p>
                <p className="text-sm text-gray-600">Alunos ativos mensais</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">92%</p>
                <p className="text-xs text-green-600">+3%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};