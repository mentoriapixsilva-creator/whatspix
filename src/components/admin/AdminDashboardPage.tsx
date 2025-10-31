import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, GraduationCap, MessageSquare, DollarSign, Eye } from 'lucide-react';

// Fix Lucide icon types to work with our component
type IconType = React.ComponentType<{ size?: number | string; className?: string }>;

interface StatCard {
  label: string;
  value: string | number;
  icon: IconType;
  color: string;
  change: string;
}

interface RecentActivity {
  id: string;
  user: string;
  action: string;
  detail: string;
  time: string;
  avatar?: string;
}

const StatCard = ({ label, value, icon: Icon, color, change }: StatCard) => (
  <div className="bg-white rounded-lg shadow p-6 flex items-center">
    <div className={`p-3 rounded-full bg-gradient-to-r ${color} text-white mr-4`}>
      <Icon size={24} />
    </div>
    <div>
      <p className="text-gray-500 text-sm">{label}</p>
      <div className="flex items-center">
        <h3 className="text-2xl font-bold">{value}</h3>
        <span className={`ml-2 text-sm ${change.startsWith('+') ? 'text-green-500' : 'text-red-500'}`}>
          {change}
        </span>
      </div>
    </div>
  </div>
);

const QuickAction = ({ 
  title, 
  description, 
  icon: Icon, 
  color, 
  onClick 
}: { 
  title: string; 
  description: string; 
  icon: IconType;
  color: string;
  onClick: () => void;
}) => (
  <div 
    className="bg-white p-4 rounded-lg shadow cursor-pointer hover:shadow-md transition-shadow"
    onClick={onClick}
  >
    <div className={`p-2 rounded-full ${color} text-white w-10 h-10 flex items-center justify-center mb-3`}>
      <Icon size={20} />
    </div>
    <h4 className="font-medium">{title}</h4>
    <p className="text-sm text-gray-500">{description}</p>
  </div>
);

export const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<StatCard[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const completionRate = 78;
  const engagementRate = 94;
  const satisfactionRate = 96;

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // In a real app, you would fetch these from your API
      const mockStats: StatCard[] = [
        { 
          label: 'Total de Alunos', 
          value: '1,247', 
          icon: Users as unknown as IconType, 
          color: 'from-blue-500 to-blue-600', 
          change: '+12%' 
        },
        { 
          label: 'Aulas Criadas', 
          value: '47', 
          icon: GraduationCap as unknown as IconType, 
          color: 'from-purple-500 to-purple-600', 
          change: '+5' 
        },
        { 
          label: 'Posts no Fórum', 
          value: '3,456', 
          icon: MessageSquare as unknown as IconType, 
          color: 'from-green-500 to-green-600', 
          change: '+89' 
        },
        { 
          label: 'Receita Total', 
          value: 'R$ 124k', 
          icon: DollarSign as unknown as IconType, 
          color: 'from-yellow-500 to-yellow-600', 
          change: '+23%' 
        },
      ];

      const mockActivities: RecentActivity[] = [
        { 
          id: '1', 
          user: 'Maria Costa', 
          action: 'completou a aula', 
          detail: 'WhatsApp Business API', 
          time: '5 min atrás', 
          avatar: 'M' 
        },
        { 
          id: '2', 
          user: 'Pedro Alves', 
          action: 'criou um post', 
          detail: 'Melhores práticas de atendimento', 
          time: '12 min atrás', 
          avatar: 'P' 
        },
        { 
          id: '3', 
          user: 'Lucas Ferreira', 
          action: 'adquiriu', 
          detail: 'Curso Completo WhatsApp Marketing', 
          time: '1h atrás', 
          avatar: 'L' 
        },
        { 
          id: '4', 
          user: 'Ana Santos', 
          action: 'completou a aula', 
          detail: 'Automação de Funis', 
          time: '2h atrás', 
          avatar: 'A' 
        },
      ];

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setStats(mockStats);
      setRecentActivities(mockActivities);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'create-class':
        navigate('/admin/aulas');
        break;
      case 'add-student':
        navigate('/admin/alunos');
        break;
      case 'view-forum':
        navigate('/forum');
        break;
      case 'view-reports':
        alert('Relatórios detalhados serão implementados em breve!');
        break;
      default:
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Painel de Controle</h1>
        <div className="flex space-x-4">
          <button 
            onClick={() => handleQuickAction('create-class')}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center"
          >
            <span className="mr-2">+</span>
            Nova Aula
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-lg font-semibold mb-4">Ações Rápidas</h2>
          <QuickAction
            title="Criar Nova Aula"
            description="Adicione um novo módulo ou lição"
            icon={GraduationCap as unknown as IconType}
            color="bg-blue-500"
            onClick={() => handleQuickAction('create-class')}
          />
          <QuickAction
            title="Adicionar Aluno"
            description="Registre um novo aluno no sistema"
            icon={Users as unknown as IconType}
            color="bg-green-500"
            onClick={() => handleQuickAction('add-student')}
          />
          <QuickAction
            title="Ver Fórum"
            description="Acompanhe as discussões"
            icon={MessageSquare as unknown as IconType}
            color="bg-purple-500"
            onClick={() => handleQuickAction('view-forum')}
          />
          <QuickAction
            title="Relatórios"
            description="Acesse análises detalhadas"
            icon={Eye as unknown as IconType}
            color="bg-yellow-500"
            onClick={() => handleQuickAction('view-reports')}
          />
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-6 h-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Atividades Recentes</h2>
              <button className="text-sm text-blue-500 hover:text-blue-700">Ver todas</button>
            </div>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium">
                    {activity.avatar || activity.user.charAt(0)}
                  </div>
                  <div className="ml-3">
                    <p className="text-sm">
                      <span className="font-medium">{activity.user}</span> {activity.action} <span className="text-blue-500">{activity.detail}</span>
                    </p>
                    <p className="text-xs text-gray-500">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Overview */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-500 text-sm font-medium mb-2">Taxa de Conclusão</h3>
          <div className="flex items-end">
            <span className="text-3xl font-bold">{completionRate}%</span>
            <span className="ml-2 text-green-500 text-sm">+5% no mês</span>
          </div>
          <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-500 h-2 rounded-full" 
              style={{ width: `${completionRate}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-500 text-sm font-medium mb-2">Engajamento</h3>
          <div className="flex items-end">
            <span className="text-3xl font-bold">{engagementRate}%</span>
            <span className="ml-2 text-green-500 text-sm">+12% no mês</span>
          </div>
          <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full" 
              style={{ width: `${engagementRate}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-500 text-sm font-medium mb-2">Satisfação</h3>
          <div className="flex items-end">
            <span className="text-3xl font-bold">{satisfactionRate}%</span>
            <span className="ml-2 text-green-500 text-sm">+3% no mês</span>
          </div>
          <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-purple-500 h-2 rounded-full" 
              style={{ width: `${satisfactionRate}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};
