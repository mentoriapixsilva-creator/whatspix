import { Tag, Palette, ExternalLink, Workflow, Bot, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export const OffersHubPage = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Dados mock de ofertas
  const offers = [
    {
      id: '1',
      name: 'Funil de Vendas - WhatsApp Business',
      description: 'Funil completo para capturar leads e converter vendas através do WhatsApp Business API',
      category: 'Vendas',
      botLink: 'https://wa.me/5511999999999?text=Olá! Tenho interesse no funil de vendas',
      features: [
        'Captura de leads automáticos',
        'Segmentação de clientes',
        'Follow-up automatizado',
        'Relatórios de conversão'
      ],
      conversionRate: '78%',
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: '2',
      name: 'Funil de Nutrição - Conteúdo',
      description: 'Funil para nutrir leads com conteúdo relevante antes da oferta principal',
      category: 'Marketing',
      botLink: 'https://wa.me/5511999999999?text=Olá! Quero saber mais sobre o funil de nutrição',
      features: [
        'Entrega de conteúdo sequencial',
        'Engajamento automatizado',
        'Qualificação de leads',
        'Métricas de interação'
      ],
      conversionRate: '65%',
      color: 'from-green-500 to-green-600'
    },
    {
      id: '3',
      name: 'Funil de Lançamento - Produto',
      description: 'Funil exclusivo para lançamentos de produtos com escassez e urgência',
      category: 'Lançamento',
      botLink: 'https://wa.me/5511999999999?text=Olá! Quero acesso ao funil de lançamento',
      features: [
        'Contagem regressiva',
        'Ofertas por tempo limitado',
        'Bônus exclusivos',
        'Prova social automática'
      ],
      conversionRate: '82%',
      color: 'from-purple-500 to-purple-600'
    },
    {
      id: '4',
      name: 'Funil de Consultoria - Agendamento',
      description: 'Funil para agendamento automático de sessões de consultoria',
      category: 'Serviços',
      botLink: 'https://wa.me/5511999999999?text=Olá! Gostaria de agendar uma consultoria',
      features: [
        'Agendamento automático',
        'Confirmações automáticas',
        'Lembretes de sessão',
        'Follow-up pós-sessão'
      ],
      conversionRate: '71%',
      color: 'from-orange-500 to-orange-600'
    }
  ];

  const handleCopyFunil = async (offerId: string, botLink: string) => {
    try {
      await navigator.clipboard.writeText(botLink);
      setCopiedId(offerId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Erro ao copiar link:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Tag size={32} />
          <h2 className="text-3xl font-bold">Ofertas & Funis</h2>
        </div>
        <p className="text-white/90 text-lg">
          Funis de vendas prontos para usar no seu WhatsApp Business
        </p>
      </div>

      {/* Lista de Ofertas */}
      <div className="space-y-6">
        {offers.map((offer) => (
          <div key={offer.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition">
            {/* Header da Oferta */}
            <div className={`bg-gradient-to-r ${offer.color} p-6`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center">
                    <Tag size={32} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">{offer.name}</h3>
                    <p className="text-white/80 text-sm">{offer.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-white">{offer.conversionRate}</div>
                  <div className="text-sm text-white/80">Taxa de Conversão</div>
                </div>
              </div>
            </div>

            {/* Conteúdo da Oferta */}
            <div className="p-6">
              <p className="text-gray-700 mb-6">{offer.description}</p>

              {/* Features */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-900 mb-3">Recursos Inclusos:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {offer.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Check size={16} className="text-green-500 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Link do Bot */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-gray-900 flex items-center gap-2">
                    <Bot size={18} />
                    Link do Funil no Bot
                  </h4>
                  <button
                    onClick={() => handleCopyFunil(offer.id, offer.botLink)}
                    className="flex items-center gap-2 text-[#25d366] hover:text-[#128c7e] text-sm font-medium transition"
                  >
                    {copiedId === offer.id ? (
                      <>
                        <Check size={16} />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy size={16} />
                        Copiar Link
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-3">
                  <code className="text-sm text-gray-600 break-all">{offer.botLink}</code>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Clique em "Copiar Link" para copiar o link do funil para usar no seu WhatsApp
                </p>
              </div>

              {/* CTA */}
              <div className="mt-6 flex items-center justify-between">
                <a
                  href={offer.botLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-[#25d366] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition"
                >
                  <ExternalLink size={18} />
                  Testar Funil
                </a>
                <div className="text-sm text-gray-500">
                  <span className="font-medium text-green-600">{offer.conversionRate}</span> de conversão média
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Seção de Ajuda */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-8 text-white">
        <div className="text-center">
          <h3 className="text-2xl font-bold mb-4">Precisa de ajuda com os funis?</h3>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Nossa equipe está pronta para te ajudar a configurar e otimizar seus funis de vendas no WhatsApp.
          </p>
          <button className="bg-white text-[#075e54] px-8 py-3 rounded-lg font-bold hover:bg-gray-100 transition">
            Falar com Suporte
          </button>
        </div>
      </div>
    </div>
  );
};