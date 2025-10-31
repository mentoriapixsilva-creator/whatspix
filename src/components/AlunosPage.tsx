import { Users, TrendingUp, Award, Star, MessageCircle } from 'lucide-react';

export const AlunosPage = () => {
  const studentResults = [
    {
      id: 1,
      name: 'Maria Silva',
      avatar: 'MS',
      course: 'WhatsApp Business API',
      result: 'Aumento de 300% nas vendas',
      before: 'R$ 2.000/mês',
      after: 'R$ 8.000/mês',
      time: '2 meses',
      badge: '🏆',
      testimonial: 'O curso mudou completamente meu negócio. As técnicas de automação salvaram horas de trabalho.',
    },
    {
      id: 2,
      name: 'João Santos',
      avatar: 'JS',
      course: 'Automação de Funis',
      result: 'Conversão de 45% para 78%',
      before: '15 vendas/semana',
      after: '45 vendas/semana',
      time: '1 mês',
      badge: '🚀',
      testimonial: 'Nunca pensese que conseguiria triplicar minhas vendas tão rápido. Valeu cada centavo!',
    },
    {
      id: 3,
      name: 'Ana Costa',
      avatar: 'AC',
      course: 'Copywriting para WhatsApp',
      result: 'Taxa de resposta 85%',
      before: '20% resposta',
      after: '85% resposta',
      time: '3 semanas',
      badge: '⭐',
      testimonial: 'Minhas mensagens agora convertem muito mais. Os clientes amam o novo estilo.',
    },
    {
      id: 4,
      name: 'Pedro Oliveira',
      avatar: 'PO',
      course: 'Chatbots Inteligentes',
      result: 'Economia de 20h/semana',
      before: '40h/semana atendimento',
      after: '20h/semana atendimento',
      time: '1.5 meses',
      badge: '🤖',
      testimonial: 'O bot atende 70% dos clientes automaticamente. Consigo focar em estratégias.',
    },
    {
      id: 5,
      name: 'Lucas Mendes',
      avatar: 'LM',
      course: 'Marketing Digital',
      result: '10x ROI em campanhas',
      before: '2x ROI',
      after: '10x ROI',
      time: '2 meses',
      badge: '💰',
      testimonial: 'Minhas campanhas nunca tiveram tanto retorno. O método é infalível.',
    },
    {
      id: 6,
      name: 'Carla Ferreira',
      avatar: 'CF',
      course: 'Vendas por WhatsApp',
      result: 'Fechamento 60% mais rápido',
      before: '7 dias para fechar',
      after: '3 dias para fechar',
      time: '1 mês',
      badge: '⚡',
      testimonial: 'Conseguia fechar vendas em metade do tempo. Meu faturamento dobrou.',
    },
  ];

  const stats = [
    { label: 'Alunos Ativos', value: '1,247', icon: Users, color: 'from-blue-500 to-blue-600' },
    { label: 'Resultado Médio', value: '+285%', icon: TrendingUp, color: 'from-green-500 to-green-600' },
    { label: 'Sucessos', value: '89%', icon: Award, color: 'from-purple-500 to-purple-600' },
    { label: 'Satisfação', value: '4.9/5', icon: Star, color: 'from-yellow-500 to-yellow-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Users size={32} />
          <h2 className="text-3xl font-bold">Resultados dos Alunos</h2>
        </div>
        <p className="text-white/90 text-lg">
          Histórias reais de transformação e sucesso com nossos métodos
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-xl shadow-lg p-6">
              <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color} text-white w-fit mb-4`}>
                <Icon size={24} />
              </div>
              <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
              <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {studentResults.map((student) => (
          <div key={student.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition">
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-white font-bold text-xl">
                  {student.avatar}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white">{student.name}</h3>
                  <p className="text-white/80 text-sm">{student.course}</p>
                </div>
                <div className="text-3xl">{student.badge}</div>
              </div>
            </div>
            
            <div className="p-6">
              <div className="mb-4">
                <h4 className="font-bold text-lg text-gray-900 mb-2">{student.result}</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Antes:</p>
                    <p className="font-semibold text-red-600">{student.before}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Depois:</p>
                    <p className="font-semibold text-green-600">{student.after}</p>
                  </div>
                </div>
              </div>
              
              <div className="mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <TrendingUp size={16} />
                  <span>Resultado em {student.time}</span>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <div className="flex items-start gap-2">
                  <MessageCircle size={16} className="text-[#25d366] mt-1 flex-shrink-0" />
                  <p className="text-sm text-gray-700 italic">"{student.testimonial}"</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-8 text-white text-center">
        <h3 className="text-2xl font-bold mb-4">Pronto para ter resultados como estes?</h3>
        <p className="text-white/90 mb-6 max-w-2xl mx-auto">
          Junte-se a milhares de alunos que transformaram seus negócios com nossos métodos comprovados
        </p>
        <button className="bg-white text-[#075e54] px-8 py-3 rounded-lg font-bold hover:bg-gray-100 transition">
          Começar Agora
        </button>
      </div>
    </div>
  );
};
