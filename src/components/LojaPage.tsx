import { useEffect, useState } from 'react';
import { ShoppingCart, ExternalLink } from 'lucide-react';
import { offersService } from '../services/supabaseService';

type PublicOffer = {
  id: string;
  title: string;
  description: string;
  category?: string;
  nicho?: string;
  bot_link?: string;
  price_cents?: number;
  currency?: string;
  active?: boolean;
  created_at?: string;
  image_url?: string;
};

export const LojaPage = () => {
  const [offers, setOffers] = useState<PublicOffer[]>([]);
  const [loading, setLoading] = useState(true);

  const categories: string[] = Array.from(new Set(['Todos', ...offers
    .map((o) => (o.nicho || '').trim())
    .filter((c) => !!c)]));
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const filteredOffers = selectedCategory === 'Todos'
    ? offers.filter((o) => o.active !== false)
    : offers.filter(o => (o.nicho || '') === selectedCategory && o.active !== false);

  const handlePurchase = (whatsapp: string, title: string) => {
    const phone = (whatsapp || '').replace(/\D/g, '');
    const msg = encodeURIComponent(`Quero a oferta "${title}".`);
    const link = phone ? `https://wa.me/${phone}?text=${msg}` : 'https://wa.me/';
    window.open(link, '_blank');
  };

  useEffect(() => {
    const loadAsync = async () => {
      setLoading(true);
      try {
        const rows = await offersService.getAll();
        const mapped: PublicOffer[] = (rows || [])
          .filter((r: any) => String(r.category || '').toLowerCase() === 'loja')
          .map((r: any) => ({
          id: r.id,
          title: r.title || r.name,
          description: r.description || '',
          category: r.category || 'Loja',
          nicho: r.nicho || '',
          bot_link: r.bot_link || '',
          price_cents: r.price_cents,
          currency: r.currency || 'BRL',
          active: r.active !== false,
          created_at: r.created_at,
          image_url: r.image_url || r.photo_url || undefined,
        }));
        setOffers(mapped);
      } catch (e) {
        console.warn('Falha ao carregar ofertas públicas:', e);
        setOffers([]);
      } finally {
        setLoading(false);
      }
    };
    loadAsync();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart size={32} />
          <h2 className="text-3xl font-bold">Loja Oficial</h2>
        </div>
        <p className="text-white/90 text-lg">
          Escolha uma oferta e finalize a compra pelo WhatsApp.
        </p>
      </div>

      {/* Como comprar (essencial) */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2">Como comprar</h3>
        <ul className="list-disc pl-5 text-gray-700 space-y-1 text-sm">
          <li>Escolha a oferta que deseja.</li>
          <li>Clique em “Comprar no WhatsApp”.</li>
          <li>Converse com o atendimento e finalize a compra.</li>
        </ul>
      </div>

      {/* Filtros (exibe apenas quando há categorias) */}
      {categories.length > 1 && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-2">Filtrar por Nicho</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-2 rounded-lg border text-sm transition ${selectedCategory === c ? 'bg-[#25d366] text-white border-transparent' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && (
          <div className="bg-white rounded-xl shadow-lg p-8 text-center text-gray-600 col-span-full">
            Carregando ofertas...
          </div>
        )}
        {!loading && filteredOffers.length === 0 && (
          <div className="bg-white rounded-xl shadow-lg p-8 text-center text-gray-600 col-span-full">
            Nenhum produto disponível no momento.
          </div>
        )}
        {filteredOffers.map((product) => (
          <div
            key={product.id}
            className={`bg-white/95 rounded-lg border border-gray-100 shadow-sm hover:shadow-md hover:ring-1 hover:ring-[#25d366]/20 transition overflow-hidden ${
              product.active ? '' : 'opacity-60'
            }`}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-4 relative">
              <div className="flex items-center gap-3">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.title} className="w-14 h-14 rounded-lg object-cover" />
                ) : (
                  <div className="w-14 h-14 bg-white/20 rounded-lg flex items-center justify-center text-2xl">🛒</div>
                )}
                <div className="flex-1">
                  <h3 className="text-lg font-extrabold text-white">{product.title}</h3>
                  <p className="text-white/80 text-xs">{product.nicho || 'Geral'}</p>
                </div>
              </div>
            </div>

            <div className="p-4">
              {/* Price */}
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl font-bold text-[#25d366]">
                    {typeof product.price_cents === 'number'
                      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: product.currency || 'BRL' }).format((product.price_cents || 0) / 100)
                      : 'Consultar'}
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-800 text-sm font-medium mb-3">{product.description || 'Oferta especial disponível via WhatsApp.'}</p>

              

              {/* CTA Button */}
              <button
                onClick={() => handlePurchase(product.bot_link || '', product.title)}
                className="w-full inline-flex items-center justify-center px-4 py-2 rounded-md border border-[#25d366] text-[#075e54] font-semibold hover:bg-[#25d366]/10 transition gap-2"
                title="Comprar via WhatsApp"
              >
                <ShoppingCart size={18} />
                Comprar no WhatsApp
                <ExternalLink size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      

      {/* FAQ removido para manter apenas o essencial na página pública */}
    </div>
  );
};