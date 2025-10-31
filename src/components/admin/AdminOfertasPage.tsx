import { useState } from 'react';
import { Copy, Check, ExternalLink, Image as ImageIcon, X, Workflow, Palette, ShoppingCart } from 'lucide-react';

export const AdminOfertasPage = () => {
  const [copiedFunnel, setCopiedFunnel] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);

  const [funnelCode, setFunnelCode] = useState('https://meu-funil.com/whatsapp-marketing-pro');
  const [creativesLink, setCreativesLink] = useState('https://drive.google.com/criativos-whatspix');

  const [offers] = useState([
    {
      id: 1,
      name: 'Curso Completo WhatsApp Marketing',
      image: '🎓',
      price: 'R$ 497,00',
      status: 'active',
    },
    {
      id: 2,
      name: 'Mentoria Individual 1:1',
      image: '👨‍🏫',
      price: 'R$ 1.997,00',
      status: 'active',
    },
  ]);

  const handleCopyFunnel = () => {
    navigator.clipboard.writeText(funnelCode);
    setCopiedFunnel(true);
    setTimeout(() => setCopiedFunnel(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Gerenciar Ofertas</h2>
        <p className="text-gray-600 mt-1">Configure funil, criativos e ofertas</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Funil */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Workflow size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Funil de Vendas</h3>
                <p className="text-white/80 text-sm">Link do funil principal</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Código/Link do Funil
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={funnelCode}
                  onChange={(e) => setFunnelCode(e.target.value)}
                  className="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                  placeholder="Cole o link do funil aqui"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleCopyFunnel}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition ${
                  copiedFunnel
                    ? 'bg-green-500 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                {copiedFunnel ? (
                  <>
                    <Check size={18} />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy size={18} />
                    Copiar Funil
                  </>
                )}
              </button>
              <a
                href={funnelCode}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition flex items-center gap-2"
              >
                <ExternalLink size={18} />
              </a>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>💡 Dica:</strong> Este link será exibido para os alunos na página de Ofertas
              </p>
            </div>
          </div>
        </div>

        {/* Card Criativos */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Palette size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Biblioteca de Criativos</h3>
                <p className="text-white/80 text-sm">Link para materiais</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Link da Biblioteca
              </label>
              <input
                type="text"
                value={creativesLink}
                onChange={(e) => setCreativesLink(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                placeholder="Ex: Google Drive, Notion, etc"
              />
            </div>

            <a
              href={creativesLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg font-medium transition"
            >
              <ExternalLink size={18} />
              Acessar Biblioteca
            </a>

            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <p className="text-sm text-purple-800">
                <strong>🎨 Sugestão:</strong> Use Google Drive ou Notion para organizar os criativos
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Card Ofertas para Compra */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <ShoppingCart size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Compre sua Oferta</h3>
                <p className="text-white/80 text-sm">Produtos e serviços disponíveis</p>
              </div>
            </div>
            <button
              onClick={() => setShowOfferModal(true)}
              className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium transition"
            >
              + Adicionar Oferta
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="border-2 border-gray-200 rounded-lg p-4 hover:border-green-500 hover:shadow-lg transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center text-3xl">
                    {offer.image}
                  </div>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Ativo
                  </span>
                </div>
                <h4 className="font-bold text-gray-900 mb-2">{offer.name}</h4>
                <p className="text-2xl font-bold text-green-600 mb-4">{offer.price}</p>
                <div className="flex gap-2">
                  <button className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">
                    Editar
                  </button>
                  <button className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition">
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>

          {offers.length === 0 && (
            <div className="text-center py-12">
              <ShoppingCart size={48} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">Nenhuma oferta cadastrada</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Adicionar Oferta */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full">
            <div className="border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Adicionar Oferta</h3>
              <button
                onClick={() => setShowOfferModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome da Oferta
                </label>
                <input
                  type="text"
                  placeholder="Ex: Curso Completo WhatsApp Marketing"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-500/20 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Imagem/Emoji
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Cole um emoji ou URL da imagem"
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-500/20 outline-none transition"
                  />
                  <button className="px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition flex items-center gap-2">
                    <ImageIcon size={18} />
                    Upload
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preço
                </label>
                <input
                  type="text"
                  placeholder="R$ 497,00"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-500/20 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Link de Compra (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-500/20 outline-none transition"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
                <button className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:shadow-lg transition">
                  Adicionar Oferta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
