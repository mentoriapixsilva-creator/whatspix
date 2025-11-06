import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { appSettingsService } from '../services/supabaseService';
import { auditService } from '../services/auditService';

type MinisiteCard = { 
  title: string; 
  url: string; 
  icon?: string; 
  description?: string; 
  color?: string;
  effect?: 'none' | 'pulse' | 'gradient' | 'bounce';
  effectIntensity?: 'low' | 'medium' | 'high';
  effectEnabled?: boolean;
  effectStrength?: number;
  gradientDirection?: '45deg' | '90deg' | '135deg';
  gradientSpeed?: number;
};
type MinisiteConfig = { displayName: string; avatarUrl?: string; cards: MinisiteCard[]; slug?: string; description?: string; phone?: string; buttonTheme?: 'dark' | 'whatsapp' };

export const MinisitePublicPage = () => {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<MinisiteConfig>({ displayName: '', avatarUrl: '', cards: [], phone: '', buttonTheme: 'dark' });
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await appSettingsService.getSetting<MinisiteConfig>('minisite_config');
        if (data) {
          setConfig({
            displayName: data.displayName || '',
            avatarUrl: data.avatarUrl || '',
            cards: Array.isArray(data.cards) ? data.cards : [],
            slug: data.slug || '',
            description: data.description || '',
            phone: data.phone || '',
            buttonTheme: (data as any).buttonTheme === 'whatsapp' ? 'whatsapp' : 'dark'
          });
        } else {
          // Fallback defensivo: garantir estrutura mínima
          setConfig({ displayName: 'Links', avatarUrl: '', cards: [], slug: '', description: '', phone: '', buttonTheme: 'dark' });
        }
        try {
          auditService.log('minisite_view', { route: '/links' });
        } catch {}
      } catch (err) {
        // Nunca travar em loading por erro de leitura
        console.warn('Erro ao carregar configuração do minisite:', err);
        setConfig({ displayName: 'Links', avatarUrl: '', cards: [], slug: '', description: '', phone: '', buttonTheme: 'dark' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleClick = (card: MinisiteCard) => {
    try {
      auditService.log('minisite_card_click', { title: card.title, url: card.url, route: '/links' });
    } catch {}
    window.open(card.url, '_blank', 'noopener,noreferrer');
  };

  // Heurística para detectar card do WhatsApp
  const whatsappCard = useMemo(() => {
    return (config.cards || []).find(c => /whatsapp|wa\.me/i.test(c.url || '') || /whats/i.test(c.title || ''));
  }, [config.cards]);

  // Filtrar cards pela busca
  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return config.cards || [];
    return (config.cards || []).filter(c => (
      (c.title || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q) ||
      (c.url || '').toLowerCase().includes(q)
    ));
  }, [config.cards, query]);

  const sortedCards = useMemo(() => {
    if (!whatsappCard) return filteredCards;
    const first = filteredCards.find(c => c === whatsappCard);
    const rest = filteredCards.filter(c => c !== whatsappCard);
    return first ? [first, ...rest] : filteredCards;
  }, [filteredCards, whatsappCard]);

  return (
    <div className="min-h-screen bg-[#0b141a] flex items-center justify-center p-4 text-[#e9edef]">
      <div className="w-full max-w-md">
        {/** Theme color derived from configuration */}
        {(() => { return null; })()}
        {/* Header estilo WhatsApp */}
        <div className="rounded-t-2xl bg-[#111b21] px-6 py-6 shadow-lg">
          <div className="flex flex-col items-center text-center gap-3">
            {/* Avatar com anel verde, acima do nome */}
            <div className="w-18 h-18">
              <div className="p-1 rounded-full" style={{ backgroundColor: '#25d366' }}>
                <div className="w-16 h-16 rounded-full overflow-hidden bg-[#1f2c34] flex items-center justify-center">
                  {config.avatarUrl ? (
                    <img src={config.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-bold">{config.displayName?.charAt(0)?.toUpperCase() || '?'}</span>
                  )}
                </div>
              </div>
            </div>
            <h1 className="text-2xl font-bold">{config.displayName || 'Links'}</h1>
            {config.phone && <p className="text-[#8696a0] text-sm">{config.phone}</p>}
            <p className="text-[#8696a0] text-sm">{(config.description || 'Página de links')}</p>
          </div>
        </div>

        {/* Ações rápidas como Conversar e Pesquisar */}
        {/** Resolve theme color once to reuse below */}
        {(() => { return null; })()}
        <div className="bg-[#111b21] px-6 pb-4">
          {/** Determine theme highlight color */}
          {(() => { return null; })()}
          <div className="grid grid-cols-2 gap-3">
            {whatsappCard ? (
              <button
                onClick={() => handleClick(whatsappCard)}
                className="flex flex-col items-center justify-center rounded-xl bg-[#1f2c34] hover:bg-[#223a41] text-[#e9edef] py-3 transition"
                style={{ border: '1px solid #20333a' }}
              >
                <span className="inline-block w-6 h-6 rounded-full text-black font-bold flex items-center justify-center" style={{ backgroundColor: (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41') }}>💬</span>
                <span className="mt-1 text-sm">Conversar</span>
              </button>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl bg-[#1f2c34] text-[#8696a0] py-3" style={{ border: '1px solid #20333a' }}>
                <span className="inline-block w-6 h-6 rounded-full bg-[#2a3b41]" />
                <span className="mt-1 text-sm">Conversar</span>
              </div>
            )}
            <button
              onClick={() => setSearchOpen(s => !s)}
              className="flex flex-col items-center justify-center rounded-xl bg-[#1f2c34] hover:bg-[#223a41] text-[#e9edef] py-3 transition"
              style={{ border: '1px solid #20333a' }}
            >
              <Search size={16} />
              <span className="mt-1 text-sm">Pesquisar</span>
            </button>
          </div>
          {searchOpen && (
            <div className="mt-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#1f2c34] text-[#e9edef] placeholder-[#8696a0] border border-[#20333a] focus:outline-none focus:ring-2"
                style={{ ['--tw-ring-color' as any]: (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41') }}
                placeholder="Buscar link"
              />
            </div>
          )}
        </div>

        {/* Conteúdo */}
        <div className="rounded-b-2xl bg-[#111b21] shadow-xl p-2">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2" style={{ borderColor: (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41') }}></div>
            </div>
          )}
          {!loading && (filteredCards.length === 0) && (
            <p className="text-center text-[#8696a0] py-4">Nenhum link configurado ainda.</p>
          )}
          {!loading && sortedCards.map((card, idx) => {
            const bg = (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41');
            
            // Determinar classes de efeito
            let effectClass = '';
            if (card.effect && card.effect !== 'none' && card.effect !== 'shine' && card.effectEnabled) {
              effectClass = `effect-${card.effect}`;
              if (card.effectIntensity) {
                effectClass += ` effect-${card.effect}-${card.effectIntensity}`;
              }
            }
            const strength = typeof card.effectStrength === 'number' ? card.effectStrength : 50;
            const duration = (card.gradientSpeed || 3000);
            const scale = 1 + (strength / 100) * 0.08;
            
            return (
              <button
                key={idx}
                onClick={() => handleClick(card)}
                className={`w-full flex items-center justify-between px-4 py-4 rounded-xl transition ${effectClass} bg-[#1f2c34] hover:bg-[#223a41] text-[#e9edef] mb-2 border border-[#20333a]`}
                style={{ ['--card-color' as any]: bg, ['--animation-duration' as any]: `${duration}ms`, ['--pulse-scale' as any]: scale.toString(), ['--gradient-angle' as any]: card.gradientDirection || '45deg', borderColor: (whatsappCard === card ? '#2c473f' : '#20333a') }}
              >
                <div className="flex items-center gap-3">
                  {card.icon && <span className="text-xl">{card.icon}</span>}
                  <div className="text-left">
                    <span className="font-medium block">{card.title}</span>
                    {card.description && <span className="text-[#8696a0] text-sm">{card.description}</span>}
                  </div>
                </div>
                <ExternalLink size={18} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MinisitePublicPage;