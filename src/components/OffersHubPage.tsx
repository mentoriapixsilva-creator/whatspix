import { Tag, Palette, ExternalLink, Workflow, Bot, Copy, Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { offerService, type Offer } from '../services/offerService';
import { studentOfferService } from '../services/studentOfferService';
import { offersService, studentOffersService } from '../services/supabaseService';
import { useAuth } from '../contexts/AuthContext';
import { permissionsService, canViewOffer } from '../services/permissionsService';
import { auditService } from '../services/auditService';

export const OffersHubPage = () => {
  const { user } = useAuth();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const loadAsync = async () => {
      setLoading(true);
      try {
        const rows = await offersService.getAll();
        const mapped: Offer[] = (rows || []).map((r: any) => ({
          id: r.id,
          name: r.title || r.name,
          description: r.description || '',
          category: r.category || 'Geral',
          botLink: r.bot_link || 'https://wa.me/',
          conversionRate: r.conversion_rate || '0%',
          status: r.active === false ? 'inactive' : 'active',
          createdAt: (r.created_at || new Date().toISOString()).split('T')[0],
          showTestButton: r.show_test_button ?? true,
          testLink: r.test_link ?? 'https://app.botprooficial.com.br/',
          _supabaseId: r.id,
        }));
        setOffers(mapped);

        // Carregar atribuições: admin vê todas; usuário vê apenas as próprias
        const assignRows = user?.role === 'admin'
          ? await studentOffersService.getAssignments()
          : (user ? await studentOffersService.getAssignmentsForUser(user.id) : []);
        const map: Record<string, string[]> = {};
        (assignRows || []).forEach((row: any) => {
          const sid = row.user_id;
          map[sid] = map[sid] || [];
          map[sid].push(row.offer_id);
        });
        setAssignments(map);
      } catch (e) {
        console.warn('Falha ao carregar dados do Supabase:', e);
        setOffers([]);
        setAssignments({});
      } finally {
        setLoading(false);
      }
    };
    loadAsync();
    const onOffers = () => loadAsync();
    const onAssignments = () => loadAsync();
    window.addEventListener('offersUpdated', onOffers as EventListener);
    window.addEventListener('assignmentsUpdated', onAssignments as EventListener);
    return () => {
      window.removeEventListener('offersUpdated', onOffers as EventListener);
      window.removeEventListener('assignmentsUpdated', onAssignments as EventListener);
    };
  }, [user?.id, user?.role]);

  const visibleOffers = useMemo(() => {
    // Regra de acesso: sem login não vê nada; admin vê todas; aluno vê atribuídas
    if (!user) return [];
    const excludeStore = (o: Offer) => (o.category || '').toLowerCase() !== 'loja';
    if (permissionsService.hasPermission(user, 'offers:view_all')) {
      return offers.filter(excludeStore);
    }
    const allowed = assignments[user.id] || [];
    return offers.filter(o => allowed.includes(o.id)).filter(excludeStore);
  }, [offers, assignments, user]);

  useEffect(() => {
    // Registrar visualização da lista de ofertas
    if (user) {
      auditService.log('offers_list_view', {
        userId: user.id,
        notes: `count=${visibleOffers.length}`
      });
    }
  }, [user, visibleOffers.length]);

  const handleCopyFunil = async (offerId: string, botLink: string) => {
    try {
      await navigator.clipboard.writeText(botLink);
      setCopiedId(offerId);
      if (user) {
        auditService.log('offer_copy_link', { userId: user.id, offerId });
      }
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Erro ao copiar link:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-6 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-1">
          <Tag size={28} />
          <h2 className="text-2xl font-bold">Ofertas & Funis</h2>
        </div>
        <p className="text-white/90 text-sm">
          Funis de vendas prontos para usar no seu WhatsApp Business
        </p>
      </div>

      {/* Lista de Ofertas */}
      <div className="space-y-6">
        {loading && (
          <div className="flex items-center justify-center min-h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          </div>
        )}
        {!loading && !user && (
          <div className="bg-white rounded-xl shadow-lg p-8 text-center text-gray-600">
            Você precisa estar logado para ver as ofertas.
          </div>
        )}
        {!loading && user && visibleOffers.length === 0 && (
          <div className="bg-white rounded-xl shadow-lg p-8 text-center text-gray-600">
            {user?.role === 'user' ? 'Nenhuma oferta atribuída para sua conta.' : 'Nenhuma oferta cadastrada no momento.'}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleOffers.map((offer) => (
          <div key={offer.id} className="bg-white/95 rounded-lg border border-gray-100 shadow-md hover:shadow-lg hover:ring-1 hover:ring-[#25d366]/30 overflow-hidden transition">
            {/* Header da Oferta */}
            <div className={`bg-gradient-to-r ${offer.color || 'from-[#25d366] to-[#128c7e]'} p-3`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
                    <Tag size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-white tracking-tight">{offer.name}</h3>
                    <p className="text-white/90 text-[11px]">{offer.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/20 text-white">
                    {offer.category}
                  </span>
                </div>
              </div>
            </div>

            {/* Conteúdo da Oferta */}
            <div className="p-3">
              <p className="text-gray-800 mb-2 text-sm font-medium">{offer.description}</p>

              {/* Features */}
              <div className="mb-3">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Recursos Inclusos:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {(offer.features || []).map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Check size={12} className="text-green-500 flex-shrink-0" />
                      <span className="text-xs text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Link do Bot */}
              <div className="bg-gray-50 rounded-lg p-2">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2 text-sm">
                    <Bot size={14} />
                    Link do Funil no Bot
                  </h4>
                  <button
                    onClick={() => handleCopyFunil(offer.id, offer.botLink)}
                    className="flex items-center gap-2 px-3 py-1 rounded-md border border-[#25d366] text-[#075e54] hover:bg-[#25d366]/10 text-xs font-semibold transition"
                  >
                    {copiedId === offer.id ? (
                      <>
                        <Check size={14} />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        Copiar Link
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-2">
                  <code className="text-xs text-gray-600 break-all">{offer.botLink}</code>
                </div>
                <p className="text-[11px] text-gray-500 mt-2">
                  Clique em "Copiar Link" para copiar o identificador do funil e colar no seu bot ou integração.
                </p>
              </div>

              {/* CTA */}
              <div className="mt-4 flex items-center justify-between">
                {offer.showTestButton !== false && (offer.testLink ?? '').trim() && (
                  <a
                    href={offer.testLink || 'https://app.botprooficial.com.br/' }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-[#25d366] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#1fbd59] transition"
                    onClick={() => user && auditService.log('offer_test_click', { userId: user.id, offerId: offer.id })}
                  >
                    <ExternalLink size={16} />
                    Testar Funil
                  </a>
                )}
                <div className="text-xs text-gray-500">
                  {user?.role === 'user' ? (
                    <span className="font-medium text-green-600">Oferta atribuída à sua conta</span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ))}
        </div>
      </div>

      {/* Seção de Ajuda */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-6 text-white">
        <div className="text-center">
          <h3 className="text-xl font-bold mb-3">Precisa de ajuda com os funis?</h3>
          <p className="text-white/90 mb-5 max-w-2xl mx-auto text-sm">
            Nossa equipe está pronta para te ajudar a configurar e otimizar seus funis de vendas no WhatsApp.
          </p>
          <button className="bg-white text-[#075e54] px-6 py-2 rounded-lg font-bold hover:bg-gray-100 transition">
            Falar com Suporte
          </button>
        </div>
      </div>
    </div>
  );
};