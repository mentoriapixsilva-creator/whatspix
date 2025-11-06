import { useState } from 'react';
import { Users, TrendingUp, Award, Star, MessageCircle, Play, Calendar, Quote, Video, ThumbsUp } from 'lucide-react';

export const AlunosPage = () => {
  // Removido: feedbacks mock dos alunos. Preparado para integração real.
  const studentFeedbacks: Array<{
    id: number;
    name: string;
    avatar: string;
    course: string;
    result: string;
    before: string;
    after: string;
    time: string;
    badge: string;
    testimonial: string;
    videoUrl: string | null;
    rating: number;
    date: string;
    category: string;
  }> = [];

  const stats: Array<{ label: string; value: string; icon: any; color: string } > = [];

  const categories: string[] = [];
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

      {/* Stats (compact premium) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.length === 0 ? (
          <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-6 col-span-full text-center text-gray-600">
            Nenhuma estatística disponível no momento.
          </div>
        ) : (
          stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
                <div className={`p-2 rounded-md bg-gradient-to-br ${stat.color} text-white w-fit mb-2`}>
                  <Icon size={20} />
                </div>
                <p className="text-gray-600 text-xs mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Filtros (compact premium) */}
      <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
        <h3 className="text-base font-bold text-gray-900 mb-3">Filtrar por Categoria</h3>
        {categories.length === 0 ? (
          <p className="text-gray-600 text-sm">Nenhuma categoria disponível no momento.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  selectedCategory === category
                    ? 'bg-[#25d366] text-white shadow-sm'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feedbacks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFeedbacks.length === 0 && (
          <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-6 text-center text-gray-600 col-span-full">
            Nenhum feedback disponível no momento.
          </div>
        )}
        {filteredFeedbacks.map((feedback) => (
          <div
            key={feedback.id}
            className="bg-white/95 rounded-lg border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:ring-1 hover:ring-[#25d366]/20 transition"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {feedback.avatar}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-extrabold text-white">{feedback.name}</h3>
                  <p className="text-white/80 text-xs">{feedback.course}</p>
                </div>
                <div className="text-2xl">{feedback.badge}</div>
              </div>
            </div>

            <div className="p-4">
              {/* Resultado Principal */}
              <div className="mb-3">
                <h4 className="font-bold text-base text-gray-900 mb-2">{feedback.result}</h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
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
              <div className="mb-3">
                <div className="flex items-center gap-2 text-xs text-gray-600 mb-2">
                  <TrendingUp size={14} />
                  <span>Resultado em {feedback.time}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] bg-[#25d366]/10 text-[#075e54] px-2 py-1 rounded-full">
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
              <div className="mb-3">
                <div className="flex items-start gap-2">
                  <Quote size={14} className="text-[#25d366] mt-1 flex-shrink-0" />
                  <p className="text-sm text-gray-700 italic">"{feedback.testimonial}"</p>
                </div>
              </div>

              {/* Vídeo (se tiver) */}
              {feedback.videoUrl && (
                <div className="mb-3">
                  <button
                    onClick={() => window.open(feedback.videoUrl, '_blank')}
                    className="w-full aspect-video bg-gray-900 rounded-md overflow-hidden hover:opacity-90 transition relative group"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${feedback.videoUrl.split('/').pop()}/maxresdefault.jpg`}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/50 transition">
                      <Play size={28} className="text-white" />
                    </div>
                  </button>
                </div>
              )}

              {/* Data */}
              <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t">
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