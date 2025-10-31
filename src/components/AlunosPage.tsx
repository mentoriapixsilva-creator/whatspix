import { useState } from 'react';
import { Users, TrendingUp, Award, Star, MessageCircle, Play, Calendar, Quote, Video, ThumbsUp } from 'lucide-react';

export const AlunosPage = () => {
  // Dados mock de feedbacks dos alunos
  const studentFeedbacks = [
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
      testimonial: 'O curso mudou completamente meu negócio. As técnicas de automação salvaram horas de trabalho e aumentaram minhas vendas drasticamente.',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      rating: 5,
      date: '2024-01-15',
      category: 'Sucesso em Vendas'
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
      testimonial: 'Nunca pensei que conseguiria triplicar minhas vendas tão rápido. O método é infalível e o suporte é excelente.',
      videoUrl: null,
      rating: 5,
      date: '2024-01-20',
      category: 'Automação'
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
      testimonial: 'Minhas mensagens agora convertem muito mais. Os clientes amam o novo estilo e meu engajamento aumentou 400%.',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      rating: 5,
      date: '2024-01-25',
      category: 'Copywriting'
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
      testimonial: 'O bot atende 70% dos clientes automaticamente. Consigo focar em estratégias e meu negócio cresceu 200%.',
      videoUrl: null,
      rating: 4,
      date: '2024-02-01',
      category: 'Automação'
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
      testimonial: 'Minhas campanhas nunca tiveram tanto retorno. O método é infalível e o acompanhamento do Gil foi fundamental.',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      rating: 5,
      date: '2024-02-05',
      category: 'Marketing'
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
      testimonial: 'Conseguia fechar vendas em metade do tempo. Meu faturamento dobrou e ainda tenho mais tempo livre.',
      videoUrl: null,
      rating: 5,
      date: '2024-02-10',
      category: 'Vendas'
    }
  ];

  const stats = [
    { label: 'Alunos Ativos', value: '1,247', icon: Users, color: 'from-blue-500 to-blue-600' },
    { label: 'Resultado Médio', value: '+285%', icon: TrendingUp, color: 'from-green-500 to-green-600' },
    { label: 'Sucessos', value: '89%', icon: Award, color: 'from-purple-500 to-purple-600' },
    { label: 'Satisfação', value: '4.9/5', icon: Star, color: 'from-yellow-500 to-yellow-600' }
  ];

  const categories = ['Todos', 'Sucesso em Vendas', 'Automação', 'Copywriting', 'Marketing'];
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const filteredFeedbacks = selectedCategory === 'Todos' 
    ? studentFeedbacks 
    : studentFeedbacks.filter(feedback => feedback.category === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Users size={32} />
          <h2 className="text-3xl font-bold">Feedback dos Alunos</h2>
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

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Filtrar por Categoria</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                selectedCategory === category
                  ? 'bg-[#25d366] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Feedbacks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFeedbacks.map((feedback) => (
          <div key={feedback.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-white font-bold text-xl">
                  {feedback.avatar}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white">{feedback.name}</h3>
                  <p className="text-white/80 text-sm">{feedback.course}</p>
                </div>
                <div className="text-3xl">{feedback.badge}</div>
              </div>
            </div>
            
            <div className="p-6">
              {/* Resultado Principal */}
              <div className="mb-4">
                <h4 className="font-bold text-lg text-gray-900 mb-2">{feedback.result}</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Antes:</p>
                    <p className="font-semibold text-red-600">{feedback.before}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Depois:</p>
                    <p className="font-semibold text-green-600">{feedback.after}</p>
                  </div>
                </div>
              </div>
              
              {/* Tempo e Categoria */}
              <div className="mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <TrendingUp size={16} />
                  <span>Resultado em {feedback.time}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-[#25d366]/10 text-[#075e54] px-2 py-1 rounded-full">
                    {feedback.category}
                  </span>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={i < feedback.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}
                      />
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Testemunho */}
              <div className="mb-4">
                <div className="flex items-start gap-2">
                  <Quote size={16} className="text-[#25d366] mt-1 flex-shrink-0" />
                  <p className="text-sm text-gray-700 italic">"{feedback.testimonial}"</p>
                </div>
              </div>

              {/* Vídeo (se tiver) */}
              {feedback.videoUrl && (
                <div className="mb-4">
                  <button
                    onClick={() => window.open(feedback.videoUrl, '_blank')}
                    className="w-full aspect-video bg-gray-900 rounded-lg overflow-hidden hover:opacity-90 transition relative group"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${feedback.videoUrl.split('/').pop()}/maxresdefault.jpg`}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/50 transition">
                      <Play size={32} className="text-white" />
                    </div>
                  </button>
                </div>
              )}
              
              {/* Data */}
              <div className="flex items-center justify-between text-xs text-gray-500 pt-4 border-t">
                <div className="flex items-center gap-1">
                  <Calendar size={14} />
                  <span>{new Date(feedback.date).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex items-center gap-1">
                  <ThumbsUp size={14} />
                  <span>Útil</span>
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