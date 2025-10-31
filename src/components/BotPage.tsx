import { Bot, ExternalLink, Video, CheckCircle } from 'lucide-react';

export const BotPage = () => {
  // Estes dados virão do admin/backend
  const botLink = 'https://wa.me/5511999999999';
  const botTitle = 'BotPro - Automação WhatsApp';
  const videoUrl = 'https://www.youtube.com/embed/dQw4w9WgXcQ';

  const features = [
    'Respostas automáticas 24/7',
    'Integração com WhatsApp Business',
    'Funis de vendas automatizados',
    'Relatórios e analytics',
    'Suporte técnico incluído',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Bot size={32} />
          <h2 className="text-3xl font-bold">{botTitle}</h2>
        </div>
        <p className="text-white/90 text-lg">
          Adicione nosso bot e automatize seu WhatsApp Business
        </p>
      </div>

      {/* Card Adicionar Bot */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="max-w-3xl mx-auto">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Adicionar Bot no WhatsApp</h3>
          <p className="text-gray-600 mb-6">
            Clique no botão abaixo para adicionar o bot no seu WhatsApp e começar a automatizar suas vendas.
          </p>

          <a
            href={botLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#25d366] text-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-[#128c7e] transition shadow-lg hover:shadow-xl"
          >
            <Bot size={24} />
            Adicionar Bot Agora
            <ExternalLink size={20} />
          </a>

          {/* Features */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <CheckCircle size={20} className="text-green-500 flex-shrink-0" />
                <span className="text-gray-700">{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Card Vídeo Tutorial */}
      {videoUrl && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Video size={28} className="text-red-600" />
              <h3 className="text-2xl font-bold text-gray-900">Como Usar o Bot</h3>
            </div>
            
            <div className="aspect-video bg-gray-900 rounded-xl overflow-hidden shadow-2xl">
              <iframe
                src={videoUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Tutorial do Bot"
              ></iframe>
            </div>

            <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>💡 Dica:</strong> Assista ao vídeo completo para aproveitar todos os recursos do bot!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Card Suporte */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-2">Precisa de ajuda?</h3>
            <p className="text-white/90">
              Nossa equipe está pronta para te auxiliar com a configuração do bot.
            </p>
          </div>
          <button className="bg-white text-[#075e54] px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition whitespace-nowrap">
            Falar com Suporte
          </button>
        </div>
      </div>
    </div>
  );
};
