import { useState, useEffect } from 'react';
import { Tag, Plus, Edit, Trash2, Search, Filter, Copy, ExternalLink } from 'lucide-react';

interface Offer {
  id: string;
  name: string;
  description: string;
  category: string;
  botLink: string;
  conversionRate: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export const AdminOffersPage = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Mock data para demonstração
    const mockOffers: Offer[] = [
      {
        id: '1',
        name: 'Funil de Vendas - WhatsApp Business',
        description: 'Funil completo para capturar leads e converter vendas',
        category: 'Vendas',
        botLink: 'https://wa.me/5511999999999?text=Olá! Tenho interesse no funil',
        conversionRate: '78%',
        status: 'active',
        createdAt: '2024-01-15'
      },
      {
        id: '2',
        name: 'Funil de Nutrição - Conteúdo',
        description: 'Funil para nutrir leads com conteúdo relevante',
        category: 'Marketing',
        botLink: 'https://wa.me/5511999999999?text=Olá! Quero saber mais',
        conversionRate: '65%',
        status: 'active',
        createdAt: '2024-01-20'
      }
    ];

    setTimeout(() => {
      setOffers(mockOffers);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredOffers = offers.filter(offer =>
    offer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    offer.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      alert('Link copiado com sucesso!');
    } catch (error) {
      console.error('Erro ao copiar link:', error);
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Ofertas</h1>
          <p className="text-gray-600">Crie e gerencie os funis de ofertas para o bot</p>
        </div>
        <button className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition">
          <Plus size={20} />
          Nova Oferta
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-blue-600" size={24} />
            <span className="text-sm font-medium text-green-600">+15%</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{offers.length}</h3>
          <p className="text-gray-600 text-sm">Total de Ofertas</p>
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-green-600" size={24} />
            <span className="text-sm font-medium text-green-600">+8%</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {offers.filter(o => o.status === 'active').length}
          </h3>
          <p className="text-gray-600 text-sm">Ofertas Ativas</p>
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-purple-600" size={24} />
            <span className="text-sm font-medium text-green-600">+12%</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">72%</h3>
          <p className="text-gray-600 text-sm">Conversão Média</p>
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-orange-600" size={24} />
            <span className="text-sm font-medium text-orange-600">-5%</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">1,247</h3>
          <p className="text-gray-600 text-sm">Cliques no Mês</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar ofertas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
            <Filter size={20} />
            Filtros
          </button>
        </div>
      </div>

      {/* Offers Table */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Oferta</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Categoria</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Conversão</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Link do Bot</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Data</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOffers.map((offer) => (
                <tr key={offer.id} className="hover:bg-gray-50">
                  <td className="py-4 px-6">
                    <div>
                      <p className="font-medium text-gray-900">{offer.name}</p>
                      <p className="text-sm text-gray-600 line-clamp-2">{offer.description}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {offer.category}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{offer.conversionRate}</span>
                      <span className="text-sm text-gray-600">conversão</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 max-w-xs truncate">
                        {offer.botLink}
                      </code>
                      <button
                        onClick={() => handleCopyLink(offer.botLink)}
                        className="text-purple-600 hover:text-purple-800"
                        title="Copiar link"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      offer.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {offer.status === 'active' ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-700">
                    {new Date(offer.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <button className="text-blue-600 hover:text-blue-800" title="Editar">
                        <Edit size={16} />
                      </button>
                      <button className="text-red-600 hover:text-red-800" title="Excluir">
                        <Trash2 size={16} />
                      </button>
                      <button className="text-purple-600 hover:text-purple-800" title="Testar">
                        <ExternalLink size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredOffers.length === 0 && (
          <div className="text-center py-12">
            <Tag size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Nenhuma oferta encontrada</p>
          </div>
        )}
      </div>
    </div>
  );
};