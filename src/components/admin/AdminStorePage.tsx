import { useEffect, useState } from 'react';
import { ShoppingCart, Search, Filter, Link as LinkIcon, ToggleLeft, ToggleRight, ExternalLink, Plus, X, Copy, Check, Trash2, Edit, Save } from 'lucide-react';
import ConfirmModal from '../ConfirmModal';
import { offersService, appSettingsService } from '../../services/supabaseService';

type StoreOffer = {
  id: string;
  title: string;
  description: string;
  active: boolean;
  bot_link?: string;
  price_cents?: number;
  currency?: string;
  created_at?: string;
  category?: string;
  nicho?: string;
};

// Mesmas opções de nicho da aba Ofertas
const CATEGORY_GROUPS: { label: string; items: string[] }[] = [
  {
    label: 'Educação e Desenvolvimento',
    items: ['Educação', 'Idiomas', 'Inglês', 'Concursos', 'Vestibular', 'Carreira', 'Produtividade', 'Desenvolvimento Pessoal', 'Relacionamentos', 'PNL', 'Coaching']
  },
  {
    label: 'Hobbies e Lifestyle',
    items: ['Pets', 'Artesanato', 'Fotografia', 'Vídeo', 'Música', 'Games']
  },
  {
    label: 'Tecnologia',
    items: ['Tecnologia', 'Programação', 'Inteligência Artificial']
  },
  {
    label: 'Espiritualidade',
    items: ['Espiritualidade', 'Astrologia', 'Tarot']
  },
  {
    label: 'Receitas e Culinária',
    items: ['Receitas', 'Gastronomia', 'Doces e Confeitaria', 'Bolos e Tortas', 'Culinária Fit']
  },
  {
    label: 'Digitais',
    items: ['Marketing Digital', 'Funis de Vendas', 'Lançamento', 'Tráfego Pago', 'Social Media', 'Copywriting', 'SEO', 'E-commerce', 'Dropshipping', 'Infoprodutos', 'Afiliados']
  }
];
const OTHER_OPTION = 'Outro…';

export const AdminStorePage = () => {
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newOffer, setNewOffer] = useState<{ title: string; description: string; nicho?: string; bot_link?: string; price?: string }>({
    title: '',
    description: '',
    nicho: '',
    bot_link: '',
    price: ''
  });
  const [categoryIsOther, setCategoryIsOther] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmState, setConfirmState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingOffer, setEditingOffer] = useState<StoreOffer | null>(null);
  const [editForm, setEditForm] = useState<{ title: string; description: string; nicho: string; bot_link: string; price: string }>({
    title: '',
    description: '',
    nicho: '',
    bot_link: '',
    price: ''
  });

  // Configuração do link público (slug)
  const [publicSlug, setPublicSlug] = useState<string>('loja-oficial');
  const [savingSlug, setSavingSlug] = useState<boolean>(false);

  const normalizeSlug = (value: string) => {
    return (value || '')
      .normalize('NFD').replace(/[^\p{ASCII}]/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  };

  useEffect(() => {
    const loadAsync = async () => {
      setLoading(true);
      try {
        const rows = await offersService.getAll();
        const mapped: StoreOffer[] = (rows || []).map((r: any) => ({
          id: r.id,
          title: r.title || r.name,
          description: r.description || '',
          active: r.active !== false,
          bot_link: r.bot_link || '',
          price_cents: r.price_cents,
          currency: r.currency || 'BRL',
          created_at: r.created_at,
          category: r.category || '',
          nicho: r.nicho || ''
        }));
        setOffers(mapped);
        // Carregar slug público salvo (se existir)
        const savedSlug = await appSettingsService.getSetting<string>('store_public_slug');
        if (savedSlug) setPublicSlug(savedSlug);
      } catch (e) {
        console.warn('Falha ao carregar ofertas da loja:', e);
        setOffers([]);
      } finally {
        setLoading(false);
      }
    };
    loadAsync();
  }, []);

  const handleSaveSlug = async () => {
    const slug = normalizeSlug(publicSlug) || 'loja-oficial';
    setPublicSlug(slug);
    setSavingSlug(true);
    try {
      const ok = await appSettingsService.setSetting('store_public_slug', slug);
      setFeedback({ type: ok ? 'success' : 'error', message: ok ? 'Link público atualizado.' : 'Falha ao salvar o link público.' });
      setTimeout(() => setFeedback(null), 2500);
    } catch (err) {
      console.error('Erro ao salvar slug público:', err);
      setFeedback({ type: 'error', message: 'Erro ao salvar o link público.' });
      setTimeout(() => setFeedback(null), 2500);
    } finally {
      setSavingSlug(false);
    }
  };

  const filteredOffers = offers.filter((o) =>
    (o.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleActive = async (offer: StoreOffer) => {
    try {
      setUpdatingId(offer.id);
      await offersService.updateOffer(offer.id, { active: !offer.active });
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, active: !o.active } : o)));
    } catch (e) {
      console.error('Erro ao alternar status da oferta:', e);
    } finally {
      setUpdatingId(null);
    }
  };

  const updateBotLink = async (offer: StoreOffer, bot_link: string) => {
    try {
      setUpdatingId(offer.id);
      await offersService.updateOffer(offer.id, { bot_link });
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, bot_link } : o)));
    } catch (e) {
      console.error('Erro ao atualizar link do bot:', e);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOffer = (offer: StoreOffer) => {
    setConfirmState({
      open: true,
      title: 'Excluir Oferta da Loja',
      message: `Tem certeza que deseja excluir "${offer.title}"? Esta ação não pode ser desfeita.`,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, open: false }));
          await offersService.deleteOffer(offer.id);
          setOffers(prev => prev.filter(o => o.id !== offer.id));
          window.dispatchEvent(new CustomEvent('offersUpdated'));
          setFeedback({ type: 'success', message: 'Oferta excluída com sucesso.' });
          setTimeout(() => setFeedback(null), 2500);
        } catch (e) {
          console.error('Erro ao excluir oferta:', e);
          setFeedback({ type: 'error', message: 'Não foi possível excluir a oferta.' });
          setTimeout(() => setFeedback(null), 2500);
        }
      }
    });
  };

  const handleCreateOffer = async () => {
    try {
      // Converter valor para centavos (BRL)
      const priceNumber = parseFloat((newOffer.price || '').replace(/[^0-9.,]/g, '').replace('.', '').replace(',', '.'));
      const price_cents = isNaN(priceNumber) ? undefined : Math.round(priceNumber * 100);
      const payload: any = {
        title: newOffer.title,
        description: newOffer.description,
        category: 'Loja',
        nicho: newOffer.nicho,
        bot_link: (newOffer.bot_link || '').replace(/\D/g, ''),
        price_cents,
        currency: 'BRL',
        active: true
      };
      const created = await offersService.createOffer(payload);
      const toAdd: StoreOffer = {
        id: created?.id || Date.now().toString(),
        title: created?.title || payload.title,
        description: created?.description || payload.description || '',
        active: created?.active !== false,
        bot_link: created?.bot_link || payload.bot_link || '',
        price_cents: created?.price_cents,
        currency: created?.currency || 'BRL',
        created_at: created?.created_at,
        category: created?.category || payload.category || '',
        nicho: created?.nicho || payload.nicho || ''
      };
      setOffers((prev) => [toAdd, ...prev]);
      setShowCreateModal(false);
      setNewOffer({ title: '', description: '', nicho: '', bot_link: '', price: '' });
      setCategoryIsOther(false);
      setFeedback({ type: 'success', message: 'Oferta criada com sucesso.' });
      setTimeout(() => setFeedback(null), 2500);
    } catch (e) {
      console.error('Erro ao criar funil/oferta:', e);
      setFeedback({ type: 'error', message: 'Não foi possível criar a oferta. Tente novamente.' });
      setTimeout(() => setFeedback(null), 2500);
    }
  };

  const openEditModal = (offer: StoreOffer) => {
    setEditingOffer(offer);
    const priceBRL = typeof offer.price_cents === 'number' ? (offer.price_cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
    setEditForm({
      title: offer.title,
      description: offer.description || '',
      nicho: offer.nicho || '',
      bot_link: offer.bot_link || '',
      price: priceBRL
    });
    setShowEditModal(true);
  };

  const handleUpdateOffer = async () => {
    if (!editingOffer) return;
    try {
      setUpdatingId(editingOffer.id);
      const priceNumber = parseFloat((editForm.price || '').replace(/[^0-9.,]/g, '').replace('.', '').replace(',', '.'));
      const price_cents = isNaN(priceNumber) ? undefined : Math.round(priceNumber * 100);
      const phone = (editForm.bot_link || '').replace(/\D/g, '');
      const patch: any = {
        title: editForm.title,
        description: editForm.description,
        nicho: editForm.nicho,
        bot_link: phone,
        price_cents,
        currency: 'BRL',
        category: 'Loja'
      };
      const updated = await offersService.updateOffer(editingOffer.id, patch);
      setOffers(prev => prev.map(o => o.id === editingOffer.id ? {
        ...o,
        title: updated?.title ?? patch.title ?? o.title,
        description: updated?.description ?? patch.description ?? o.description,
        nicho: updated?.nicho ?? patch.nicho ?? o.nicho,
        bot_link: updated?.bot_link ?? patch.bot_link ?? o.bot_link,
        price_cents: updated?.price_cents ?? patch.price_cents ?? o.price_cents,
        currency: updated?.currency ?? o.currency
      } : o));
      setShowEditModal(false);
      setEditingOffer(null);
      setFeedback({ type: 'success', message: 'Oferta atualizada com sucesso.' });
      setTimeout(() => setFeedback(null), 2500);
    } catch (e) {
      console.error('Erro ao atualizar oferta:', e);
      setFeedback({ type: 'error', message: 'Não foi possível atualizar a oferta.' });
      setTimeout(() => setFeedback(null), 2500);
    } finally {
      setUpdatingId(null);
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
      {feedback && (
        <div className={`rounded-lg p-3 ${feedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{feedback.message}</div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Loja</h1>
          <p className="text-gray-600">Controle de ofertas visíveis na página pública</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition"
          >
            <Plus size={18} />
            Criar Oferta
          </button>
          <a
            href={`/l/${normalizeSlug(publicSlug)}`}
            target="_self"
            className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
            title="Abrir link público da loja"
          >
            <ExternalLink size={18} />
            Ver Loja
          </a>
        </div>
      </div>

      {/* Configuração do Link Público da Loja */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
          <LinkIcon size={18} />
          Link público da loja
        </h3>
        <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-gray-600 text-sm select-none">/l/</span>
            <input
              type="text"
              placeholder="ex.: loja-gil"
              value={publicSlug}
              onChange={(e) => setPublicSlug(e.target.value)}
              onBlur={(e) => setPublicSlug(normalizeSlug(e.target.value))}
              className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleSaveSlug}
            disabled={savingSlug}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-white ${savingSlug ? 'bg-gray-400' : 'bg-purple-600 hover:bg-purple-700'} transition`}
          >
            <Save size={18} />
            Salvar
          </button>
          <div className="text-sm text-gray-600">
            Link atual: <a href={`/l/${normalizeSlug(publicSlug)}`} className="text-purple-700 underline" target="_self">{`/l/${normalizeSlug(publicSlug)}`}</a>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-2">Use letras, números e hífens. Exemplo: "loja-gil".</p>
      </div>

      {/* Filtros */}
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

      {/* Tabela de Ofertas */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Oferta</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Nicho</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">WhatsApp</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
        {filteredOffers.map((offer) => (
                <tr key={offer.id} className="hover:bg-gray-50">
                  <td className="py-4 px-6">
                    <div>
                      <p className="font-medium text-gray-900">{offer.title}</p>
                      <p className="text-sm text-gray-600 line-clamp-2">{offer.description}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm text-gray-700">{offer.nicho || '—'}</span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="inline-flex items-center gap-2">
                      {offer.active ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">Ativa</span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">Inativa</span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <LinkIcon size={16} className="text-gray-500" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]{10,15}"
                          value={offer.bot_link || ''}
                          onChange={(e) => updateBotLink(offer, e.target.value.replace(/\D/g, ''))}
                          placeholder="Ex: (99) 9 9999-9999"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                        />
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleActive(offer)}
                        disabled={updatingId === offer.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition ${offer.active ? 'border-green-600 text-green-700 hover:bg-green-50' : 'border-gray-400 text-gray-700 hover:bg-gray-50'}`}
                      >
                        {offer.active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                        {offer.active ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        onClick={() => openEditModal(offer)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-600 text-blue-700 hover:bg-blue-50"
                        title="Editar oferta"
                      >
                        <Edit size={16} />
                        Editar
                      </button>
                      {offer.bot_link && (
                        <button
                          onClick={async () => {
                            try {
                              const phone = (offer.bot_link || '').replace(/\D/g, '');
                              const msg = encodeURIComponent(`Quero a oferta "${offer.title}".`);
                              const link = phone ? `https://wa.me/${phone}?text=${msg}` : 'https://wa.me/';
                              await navigator.clipboard.writeText(link);
                              setCopiedId(offer.id);
                              setTimeout(() => setCopiedId(null), 2000);
                            } catch (err) {
                              console.error('Erro ao copiar link:', err);
                            }
                          }}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-purple-600 text-purple-700 hover:bg-purple-50"
                          title="Copiar link do WhatsApp"
                        >
                          {copiedId === offer.id ? (<><Check size={16} /> Copiado!</>) : (<><Copy size={16} /> Copiar Link</>)}
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteOffer(offer)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-600 text-red-700 hover:bg-red-50"
                        title="Excluir oferta"
                      >
                        <Trash2 size={16} />
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Estado vazio */}
      {filteredOffers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-xl shadow-lg">
          <div className="text-5xl mb-4">🛒</div>
          <h3 className="text-xl font-semibold text-gray-900">Nenhum funil encontrado</h3>
          <p className="text-gray-600 mt-2 text-center max-w-md">
            Crie e ative funis para que apareçam aqui na loja.
          </p>
        </div>
      )}

      {/* Create Funil Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Criar Oferta</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome da Oferta</label>
                <input
                  type="text"
                  value={newOffer.title}
                  onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: Funil Black Friday"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nicho</label>
                <select
                  value={categoryIsOther ? OTHER_OPTION : (newOffer.nicho || '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === OTHER_OPTION) {
                      setCategoryIsOther(true);
                      setNewOffer({ ...newOffer, nicho: '' });
                    } else {
                      setCategoryIsOther(false);
                      setNewOffer({ ...newOffer, nicho: val });
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  {/* Opcionalmente incluir "Loja" fixa como recomendação */}
                  {CATEGORY_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={OTHER_OPTION}>{OTHER_OPTION}</option>
                </select>
                {categoryIsOther && (
                  <input
                    type="text"
                    value={newOffer.nicho || ''}
                    onChange={(e) => setNewOffer({ ...newOffer, nicho: e.target.value })}
                    placeholder="Digite o nicho"
                    className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Valor (R$)</label>
                <input
                  type="text"
                  value={newOffer.price}
                  onChange={(e) => setNewOffer({ ...newOffer, price: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: 49,90"
                />
                <p className="text-xs text-gray-500 mt-1">Informe o valor em reais (ex.: 49,90). Opcional.</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
                <textarea
                  rows={3}
                  value={newOffer.description}
                  onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descreva o funil rapidamente..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">WhatsApp (número)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10,15}"
                  value={newOffer.bot_link}
                  onChange={(e) => setNewOffer({ ...newOffer, bot_link: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: (99) 9 9999-9999"
                />
                <p className="text-xs text-gray-500 mt-1">Informe o número com DDD. Exemplo: (99) 9 9999-9999</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancelar</button>
              <button onClick={handleCreateOffer} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition">Criar</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Offer Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Editar Oferta</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome da Oferta</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nicho</label>
                <select
                  value={editForm.nicho}
                  onChange={(e) => setEditForm({ ...editForm, nicho: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  {CATEGORY_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="">Outro…</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">WhatsApp (número)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10,15}"
                  value={editForm.bot_link}
                  onChange={(e) => setEditForm({ ...editForm, bot_link: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: (99) 9 9999-9999"
                />
                <p className="text-xs text-gray-500 mt-1">Informe o número com DDD. Exemplo: (99) 9 9999-9999</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Valor (R$)</label>
                <input
                  type="text"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: 49,90"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowEditModal(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancelar</button>
              <button onClick={handleUpdateOffer} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">Salvar</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, open: false }))}
      />
    </div>
  );
};

export default AdminStorePage;