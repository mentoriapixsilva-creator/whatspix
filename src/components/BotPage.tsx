import { Bot, ExternalLink, Video, CheckCircle, Play, BookOpen, MessageSquare, Settings, Zap } from 'lucide-react';

export const BotPage = () => {
  // Dados do tutorial
  const tutorialSteps = [
    {
      id: 1,
      title: 'Passo 1: Adicionar o Bot no WhatsApp',
      description: 'Clique no botão abaixo para adicionar o BotPro no seu WhatsApp Business',
      icon: <MessageSquare size={24} />,
      action: 'addBot',
      buttonText: 'Adicionar Bot Agora'
    },
    {
      id: 2,
      title: 'Passo 2: Configurar Mensagens Automáticas',
      description: 'Personalize as mensagens de boas-vindas e respostas automáticas',
      icon: <Settings size={24} />,
      action: 'configure',
      buttonText: 'Ver Tutorial de Configuração'
    },
    {
      id: 3,
      title: 'Passo 3: Conectar seus Funis',
      description: 'Integre seus funis de vendas com o bot para automação completa',
      icon: <Zap size={24} />,
      action: 'connect',
      buttonText: 'Conectar Funis'
    }
  ];

  const features = [
    'Respostas automáticas 24/7',
    'Integração com WhatsApp Business',
    'Funis de vendas automatizados',
    'Relatórios e analytics',
    'Suporte técnico incluído',
    'Personalização completa'
  ];

  const botLink = 'https://wa.me/5511999999999';
  const videoUrl = 'https://www.youtube.com/embed/dQw4w9WgXcQ';

  const handleAction = (action: string) => {
    switch (action) {
      case 'addBot':
        window.open(botLink, '_blank');
        break;
      case 'configure':
        // Aqui abriria o tutorial de configuração
        console.log('Abrir tutorial de configuração');
        break;
      case 'connect':
        // Aqui abriria a página de conexão de funis
        console.log('Abrir conexão de funis');
        break;
      default:
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Bot size={32} />
          <h2 className="text-3xl font-bold">BotPro - Tutorial Completo</h2>
        </div>
        <p className="text-white/90 text-lg">
          Aprenda a configurar e usar nosso bot de WhatsApp Business
        </p>
      </div>

      {/* Passos do Tutorial */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <BookOpen size={28} className="text-purple-600" />
          Como Começar
        </h3>
        
        <div className="space-y-6">
          {tutorialSteps.map((step, index) => (
            <div key={step.id} className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">
                {index + 1}
              </div>
              <div className="flex-1">
                <h4 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                  {step.icon}
                  {step.title}
                </h4>
                <p className="text-gray-600 mb-4">{step.description}</p>
                <button
                  onClick={() => handleAction(step.action)}
                  className="bg-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-purple-700 transition flex items-center gap-2"
                >
                  {step.action === 'addBot' && <ExternalLink size={18} />}
                  {step.action === 'configure' && <Settings size={18} />}
                  {step.action === 'connect' && <Zap size={18} />}
                  {step.buttonText}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vídeo Tutorial */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center gap-3 mb-6">
          <Video size={28} className="text-red-600" />
          <h3 className="text-2xl font-bold text-gray-900">Vídeo Tutorial Completo</h3>
        </div>
        
        <div className="aspect-video bg-gray-900 rounded-xl overflow-hidden shadow-2xl mb-6">
          <iframe
            src={videoUrl}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Tutorial do BotPro"
          ></iframe>
        </div>

        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>💡 Dica:</strong> Assista ao vídeo completo para aproveitar todos os recursos do bot!
          </p>
        </div>
      </div>

      {/* Recursos do Bot */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <CheckCircle size={28} className="text-green-600" />
          Recursos do BotPro
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((feature, index) => (
            <div key={index} className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <CheckCircle size={20} className="text-green-500 flex-shrink-0" />
              <span className="text-gray-700">{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Card Adicionar Bot */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-8 text-white">
        <div className="text-center">
          <Bot size={48} className="mx-auto mb-4" />
          <h3 className="text-2xl font-bold mb-4">Pronto para começar?</h3>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Adicione o BotPro ao seu WhatsApp Business e comece a automatizar suas vendas hoje mesmo!
          </p>
          <a
            href={botLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white text-[#075e54] px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-100 transition shadow-lg hover:shadow-xl"
          >
            <Bot size={24} />
            Adicionar Bot Agora
            <ExternalLink size={20} />
          </a>
        </div>
      </div>

      {/* Suporte */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="text-center">
          <MessageSquare size={48} className="mx-auto mb-4 text-[#25d366]" />
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Precisa de ajuda?</h3>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Nossa equipe está pronta para te auxiliar com a configuração do bot e tirar todas as suas dúvidas.
          </p>
          <button className="bg-[#25d366] text-white px-8 py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition">
            Falar com Suporte
          </button>
        </div>
      </div>
    </div>
  );
};