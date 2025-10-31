import { Tag, Palette, ExternalLink, Workflow, Bot } from 'lucide-react';

export const OffersHubPage = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Tag size={32} />
          <h2 className="text-3xl font-bold">Ofertas & Criativos</h2>
        </div>
        <p className="text-white/90 text-lg">
          Ferramentas e materiais para impulsionar suas vendas
        </p>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Ofertas */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition">
          <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-6">
            <div className="flex items-center gap-3 text-white">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Tag size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Ofertas</h3>
                <p className="text-white/80 text-sm">Ferramentas de conversão</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Funil */}
            <div className="group cursor-pointer">
              <div className="flex items-start gap-4 p-4 rounded-lg border-2 border-gray-200 hover:border-[#25d366] hover:bg-[#25d366]/5 transition">
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                  <Workflow size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 text-lg mb-1 group-hover:text-[#075e54] transition">
                    Funil de Vendas
                  </h4>
                  <p className="text-gray-600 text-sm mb-3">
                    Funil completo otimizado para conversão via WhatsApp
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      <ExternalLink size={12} />
                      Acessar Funil
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BotPro */}
            <div className="group cursor-pointer">
              <div className="flex items-start gap-4 p-4 rounded-lg border-2 border-gray-200 hover:border-[#25d366] hover:bg-[#25d366]/5 transition">
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                  <Bot size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 text-lg mb-1 group-hover:text-[#075e54] transition">
                    Link BotPro
                  </h4>
                  <p className="text-gray-600 text-sm mb-3">
                    Automação profissional de WhatsApp Business
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-600 bg-purple-50 px-3 py-1 rounded-full">
                      <ExternalLink size={12} />
                      Acessar BotPro
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Info adicional */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>💡 Dica:</strong> Use o funil junto com o BotPro para maximizar suas conversões!
              </p>
            </div>
          </div>
        </div>

        {/* Card Criativos */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6">
            <div className="flex items-center gap-3 text-white">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Palette size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Criativos</h3>
                <p className="text-white/80 text-sm">Materiais prontos</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Criativos - Opção 1: Link Externo */}
            <div className="group cursor-pointer">
              <div className="flex items-start gap-4 p-4 rounded-lg border-2 border-gray-200 hover:border-purple-500 hover:bg-purple-50 transition">
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-600 rounded-lg flex items-center justify-center shadow-lg">
                  <Palette size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 text-lg mb-1 group-hover:text-purple-600 transition">
                    Biblioteca de Criativos
                  </h4>
                  <p className="text-gray-600 text-sm mb-3">
                    Templates, artes e materiais prontos para suas campanhas
                  </p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">Templates</span>
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">Stickers</span>
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">Scripts</span>
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">Artes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-600 bg-purple-50 px-3 py-1 rounded-full">
                      <ExternalLink size={12} />
                      Acessar Criativos
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Preview de Criativos */}
            <div className="grid grid-cols-2 gap-3">
              <div className="aspect-square rounded-lg bg-gradient-to-br from-purple-100 to-pink-100 p-4 flex items-center justify-center border-2 border-purple-200">
                <div className="text-center">
                  <Palette size={32} className="text-purple-600 mx-auto mb-2" />
                  <p className="text-xs font-medium text-purple-800">Templates</p>
                </div>
              </div>
              <div className="aspect-square rounded-lg bg-gradient-to-br from-blue-100 to-cyan-100 p-4 flex items-center justify-center border-2 border-blue-200">
                <div className="text-center">
                  <Tag size={32} className="text-blue-600 mx-auto mb-2" />
                  <p className="text-xs font-medium text-blue-800">Stickers</p>
                </div>
              </div>
            </div>

            {/* Info adicional */}
            <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-sm text-purple-800">
                <strong>🎨 Novidade:</strong> Novos criativos adicionados semanalmente!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Seção de Ajuda */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-6 text-white">
        <h3 className="text-xl font-bold mb-2">Precisa de ajuda?</h3>
        <p className="text-white/90 mb-4">
          Nossa equipe está pronta para te auxiliar com qualquer dúvida sobre ofertas e criativos.
        </p>
        <button className="bg-white text-[#075e54] px-6 py-2 rounded-lg font-medium hover:bg-gray-100 transition">
          Falar com Suporte
        </button>
      </div>
    </div>
  );
};
