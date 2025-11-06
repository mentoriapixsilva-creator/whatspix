import { useEffect, useState } from 'react';
import { Save, Upload, Plus, Trash2, ExternalLink, Link2, GripVertical, Copy, Palette, CheckCircle2 } from 'lucide-react';
import { appSettingsService } from '../../services/supabaseService';
import { uploadAvatar } from '../../services/storageService';
import { useAuth } from '../../contexts/AuthContext';

  type MinisiteCard = { 
    title: string; 
    url: string; 
    icon?: string; 
    description?: string; 
    color?: string;
    effect?: 'none' | 'pulse' | 'gradient' | 'bounce';
    effectIntensity?: 'low' | 'medium' | 'high';
    effectEnabled?: boolean;
    effectStrength?: number; // 0-100
    gradientDirection?: '45deg' | '90deg' | '135deg';
    gradientSpeed?: number; // ms scale mapped to duration
  };

 type MinisiteConfig = {
  displayName: string;
  avatarUrl?: string;
  cards: MinisiteCard[];
  description?: string;
  phone?: string;
  buttonTheme?: 'dark' | 'whatsapp';
};

export const AdminMinisitePage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<MinisiteConfig>({ displayName: '', avatarUrl: '', cards: [], description: '', phone: '', buttonTheme: 'dark' });
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    const load = async () => {
      const data = await appSettingsService.getSetting<MinisiteConfig>('minisite_config');
      if (data) {
        setConfig({
          displayName: data.displayName || '',
          avatarUrl: data.avatarUrl || '',
          cards: Array.isArray(data.cards) ? data.cards : [],
          description: data.description || '',
          phone: data.phone || '',
          buttonTheme: (data as any).buttonTheme === 'whatsapp' ? 'whatsapp' : 'dark'
        });
      }
      setLoading(false);
    };
    load();
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadStatus('Nenhum arquivo selecionado');
      return;
    }
    if (!user?.id) {
      setUploadStatus('Você precisa estar autenticado para enviar a foto');
      return;
    }
    // Validações simples de tipo/tamanho para evitar erros imediatos
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (file.type && !allowedTypes.includes(file.type)) {
      setUploadStatus('Formato inválido. Use JPG, PNG ou WEBP');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadStatus('Arquivo muito grande (máx. 10MB)');
      e.target.value = '';
      return;
    }
    try {
      setUploadingAvatar(true);
      setUploadStatus('Enviando…');
      const localUrl = URL.createObjectURL(file);
      setAvatarPreview(localUrl);
      const res = await uploadAvatar(user.id, file);
      // Atualiza e persiste imediatamente para evitar perda
      setConfig(prev => ({ ...prev, avatarUrl: res.publicUrl || prev.avatarUrl }));
      setAvatarPreview(res.publicUrl || '');
      setUploadStatus('Foto atualizada!');
      await appSettingsService.setSetting('minisite_config', {
        displayName: (config.displayName || '').trim(),
        avatarUrl: res.publicUrl || (config.avatarUrl || '').trim(),
        cards: (config.cards || []).map(c => ({
          title: (c.title || '').trim(),
          url: (c.url || '').trim(),
          icon: (c.icon || '').trim(),
          description: (c.description || '').trim()
        })),
        description: (config.description || '').trim(),
        buttonTheme: config.buttonTheme === 'whatsapp' ? 'whatsapp' : 'dark'
      });
    } catch (err: any) {
      console.error('Falha ao enviar avatar:', err);
      const msg = String(err?.message || err);
      if (/bucket\s*not\s*found|not\s*authorized|invalid\s*bucket/i.test(msg)) {
        setUploadStatus('Falha no bucket. Tente novamente mais tarde.');
      } else {
        setUploadStatus('Falha no envio. Tente novamente.');
      }
    } finally {
      setUploadingAvatar(false);
      // Permite reenviar o mesmo arquivo
      e.target.value = '';
    }
  };

  const addCard = () => {
    // Novo card sempre inicia com https:// para links externos
    setConfig(prev => ({ ...prev, cards: [...prev.cards, { title: '', url: 'https://', effect: 'none', effectIntensity: 'medium', effectEnabled: false, effectStrength: 50, gradientDirection: '45deg', gradientSpeed: 3000 }] }));
  };

  const removeCard = (index: number) => {
    setConfig(prev => ({ ...prev, cards: prev.cards.filter((_, i) => i !== index) }));
  };

  const updateCard = (index: number, patch: Partial<MinisiteCard>) => {
    setConfig(prev => ({
      ...prev,
      cards: prev.cards.map((c, i) => i === index ? { ...c, ...patch } : c)
    }));
  };

  const themeColors = ['#25d366', '#128c7e', '#075e54', '#4caf50', '#1f2937', '#0ea5e9', '#f59e0b', '#ef4444'];

  const onDragStart = (index: number) => setDragIndex(index);
  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const onDrop = (index: number) => {
    if (dragIndex === null || dragIndex === index) return;
    setConfig(prev => {
      const arr = [...prev.cards];
      const [moved] = arr.splice(dragIndex, 1);
      arr.splice(index, 0, moved);
      return { ...prev, cards: arr };
    });
    setDragIndex(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const trimmed: MinisiteConfig = {
        displayName: (config.displayName || '').trim(),
        avatarUrl: (config.avatarUrl || '').trim(),
        cards: (config.cards || [])
          .map(c => ({
            title: (c.title || '').trim(),
            url: (() => {
              let u = (c.url || '').trim();
              if (!u) return 'https://';
              if (!u.startsWith('http://') && !u.startsWith('https://')) {
                u = 'https://' + u.replace(/^\/+/, '');
              }
              return u;
            })(),
            icon: (c.icon || '').trim(),
            description: (c.description || '').trim(),
            effect: c.effect || 'none',
            effectEnabled: !!c.effectEnabled,
            effectStrength: typeof c.effectStrength === 'number' ? c.effectStrength : 50,
            gradientDirection: c.gradientDirection || '45deg',
            gradientSpeed: typeof c.gradientSpeed === 'number' ? c.gradientSpeed : 3000
          }))
          .filter(c => c.title && c.url),
        description: (config.description || '').trim(),
        phone: (config.phone || '').trim(),
        buttonTheme: config.buttonTheme === 'whatsapp' ? 'whatsapp' : 'dark'
      };

      // Auto-inserir cartão WhatsApp se houver telefone e nenhum cartão de WhatsApp
      const hasWhatsapp = trimmed.cards.some(c => /whatsapp|wa\.me/i.test(c.url || '') || /whats/i.test(c.title || ''));
      const digits = (trimmed.phone || '').replace(/\D/g, '');
      if (!hasWhatsapp && digits) {
        const waUrl = `https://wa.me/${digits}`;
        trimmed.cards = [
          { title: 'WhatsApp', url: waUrl, icon: '💬', description: 'Conversar no WhatsApp' },
          ...trimmed.cards
        ];
      }
      await appSettingsService.setSetting('minisite_config', trimmed);
      setUploadStatus('Configuração salva!');
    } catch (err) {
      console.error('Falha ao salvar configuração do minisite:', err);
    } finally {
      setSaving(false);
    }
  };

  const publicUrl = `${window.location.origin}/links`;
  const aliasUrl = '';

  const copyPublicUrl = async () => {
    const url = publicUrl;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Links</h1>
          <p className="text-gray-600">Página de links</p>
        </div>
        <div className="flex items-center gap-2">
          <a href={publicUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition">
            <ExternalLink size={16} />
            Abrir página pública
          </a>
          <button onClick={copyPublicUrl} className="flex items-center gap-2 bg-gray-100 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-200 transition">
            {copiedUrl ? <CheckCircle2 size={16} className="text-emerald-600" /> : <Copy size={16} />}
            {copiedUrl ? 'Copiado!' : 'Copiar URL'}
          </button>
          <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 bg-[#075e54] text-white px-4 py-2 rounded-lg hover:bg-[#064c45] transition disabled:opacity-60">
            <Save size={16} />
            Salvar
          </button>
        </div>
      </div>

      {/* Configurações principais */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Link2 size={20} />
          Identidade da Página de links
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Foto de Perfil</label>
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 bg-gray-100 rounded-full overflow-hidden flex items-center justify-center">
                {(avatarPreview || config.avatarUrl) ? (
                  <img src={avatarPreview || config.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Upload size={32} className="text-gray-400" />
                )}
              </div>
              <div>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" id="avatar-upload" />
                <label htmlFor="avatar-upload" className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition cursor-pointer inline-flex items-center gap-2">
                  <Upload size={16} />
                  Enviar foto
                </label>
                <p className="text-sm text-gray-500 mt-2">Formatos: PNG, JPG, WEBP (máx. 10MB)</p>
                {uploadingAvatar && (
                  <p className="text-sm text-emerald-700 mt-1">{uploadStatus}</p>
                )}
                {!uploadingAvatar && uploadStatus && (
                  <p className="text-sm text-gray-600 mt-1">{uploadStatus}</p>
                )}
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <label className="block text-sm font-medium text-gray-700">Nome</label>
            <input
              type="text"
              value={config.displayName}
              onChange={(e) => setConfig(prev => ({ ...prev, displayName: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
              placeholder="Seu nome ou @usuario"
            />
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Descrição (subtítulo)</label>
              <input
                type="text"
                value={config.description || ''}
                onChange={(e) => setConfig(prev => ({ ...prev, description: e.target.value.slice(0, 80) }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
                placeholder="Ex.: Página de links, Portfólio, recomendações, etc."
                maxLength={80}
              />
              <p className="text-xs text-gray-500 mt-1">{(config.description?.length || 0)}/80 caracteres</p>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Tema do botão</label>
              <select
                value={config.buttonTheme || 'dark'}
                onChange={(e) => setConfig(prev => ({ ...prev, buttonTheme: (e.target.value as 'dark' | 'whatsapp') }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
              >
                <option value="dark">Dark (#223A41)</option>
                <option value="whatsapp">WhatsApp (#25d366)</option>
              </select>
              <div className="mt-2">
                <button type="button" className="px-3 py-2 rounded-md text-white" style={{ backgroundColor: (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41') }} disabled>
                  Prévia de botão
                </button>
              </div>
            </div>
            {/* Campo de slug removido conforme solicitado */}
          </div>
        </div>
      </div>

      {/* Cards e Links - layout premium */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Cards e Links</h2>
          {/* Seletor de cores removido: layout padrão */}
        </div>

        <div className="space-y-4">
          {config.cards.map((card, idx) => (
            <div
              key={idx}
              className="group flex flex-col md:flex-row items-stretch gap-4 p-4 border border-gray-200 rounded-xl hover:shadow-md transition bg-white"
              draggable
              onDragStart={() => onDragStart(idx)}
              onDragOver={onDragOver}
              onDrop={() => onDrop(idx)}
            >
              <div className="flex md:flex-col items-center justify-center md:justify-start text-gray-500">
                <GripVertical className="opacity-70" />
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Título</label>
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => updateCard(idx, { title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
                    placeholder="Ex.: Meu Site, YouTube, Oferta"
                  />
                  <div className="mt-2">
                    <label className="block text-xs font-medium text-gray-600">Ícone (emoji ou texto)</label>
                    <input
                      type="text"
                      value={card.icon || ''}
                      onChange={(e) => updateCard(idx, { icon: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent"
                      placeholder="🔗, 📷, 🎵"
                    />
                    <div className="mt-2">
                      <div className="flex flex-wrap gap-2 mb-2">
                        {/* Principais emojis - WhatsApp, YouTube, Site, Loja */}
                        {['📱','📸','🎥','🌐','🛍️','🔗','📷','🎵','▶️','💬','✉️','☎️','💻','📊','💎','🎯','📚','🎁','🎉','📣'].map((emj) => (
                          <button
                            key={emj}
                            type="button"
                            onClick={() => updateCard(idx, { icon: emj })}
                            className="px-2 py-1 rounded-md border border-gray-300 hover:bg-gray-100 transition-colors"
                            title="Inserir emoji"
                          >{emj}</button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          // Mostrar todos os emojis em um modal/expansão
                          const allEmojis = [
                            '🔗','📷','🎵','▶️','💬','🛍️','🌐','✉️','☎️','🐦','💻','🎬','📱','💎','🎯','📊','🎨','📚','🎭','🎪','🏆','✨','⭐','🔥','💡','📈','💼','🎁','💝','🎉','📣','👥','🤝','💪','🙌','👑','🎓','🏅','🎖️','🥇','🥈','🥉',
                            '📘','📸','🎥','📺','🔴','📌','💬','👤','👥','💼','🌍','📡','🔊','📢','📲','💻','🌐','📊','📈','📉','📋','📅','📆','🎯','📍','🔍','🔎','📝','📄','📎','📏','📐','📌','📍','🔖','🏷️','💰','💵','💴','💶','💷','💳','💎','⚡','🚀','📡','🔭','🔬','💉','💊','🔧','🔨','⚙️','🔩','🔗','📎','📏','📐','📌','📍','🔖','🏷️'
                          ];
                          
                          // Criar um container para mostrar todos os emojis
                          const emojiContainer = document.createElement('div');
                          emojiContainer.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
                          emojiContainer.innerHTML = `
                            <div class="bg-white rounded-xl p-6 max-w-2xl max-h-96 overflow-y-auto">
                              <div class="flex justify-between items-center mb-4">
                                <h3 class="text-lg font-bold">Todos os Emojis</h3>
                                <button onclick="this.parentElement.parentElement.parentElement.remove()" class="text-gray-500 hover:text-gray-700">✕</button>
                              </div>
                              <div class="grid grid-cols-8 gap-2">
                                ${allEmojis.map(emj => `
                                  <button 
                                    type="button" 
                                    onclick="window.parent.postMessage({ type: 'selectEmoji', emoji: '${emj}', cardIndex: ${idx} }, '*')"
                                    class="p-2 rounded-md border border-gray-300 hover:bg-gray-100 text-lg"
                                  >${emj}</button>
                                `).join('')}
                              </div>
                            </div>
                          `;
                          
                          // Adicionar listener para receber a seleção
                          const messageHandler = (event) => {
                            if (event.data.type === 'selectEmoji' && event.data.cardIndex === idx) {
                              updateCard(idx, { icon: event.data.emoji });
                              emojiContainer.remove();
                              window.removeEventListener('message', messageHandler);
                            }
                          };
                          window.addEventListener('message', messageHandler);
                          
                          document.body.appendChild(emojiContainer);
                        }}
                        className="text-sm text-blue-600 hover:text-blue-800 underline mb-2"
                      >
                        + Ver todos os emojis
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const emojiPicker = prompt('Digite qualquer emoji:', '');
                          if (emojiPicker) {
                            updateCard(idx, { icon: emojiPicker });
                          }
                        }}
                        className="mt-2 text-sm text-blue-600 hover:text-blue-800 underline"
                      >
                        + Inserir emoji personalizado
                      </button>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">URL</label>
                  <input
                    type="text"
                    value={card.url}
                    onChange={(e) => {
                      let url = e.target.value.trim();
                      // Sempre garantir prefixo https://
                      if (!url.startsWith('http://') && !url.startsWith('https://')) {
                        url = 'https://' + url.replace(/^\/+/, '');
                      }
                      updateCard(idx, { url });
                    }}
                    onBlur={(e) => {
                      let url = (e.target.value || '').trim();
                      if (!url) url = 'https://';
                      if (!url.startsWith('http://') && !url.startsWith('https://')) {
                        url = 'https://' + url.replace(/^\/+/, '');
                      }
                      updateCard(idx, { url });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
                    placeholder="https://..."
                  />
                  <div className="mt-2">
                    <label className="block text-xs font-medium text-gray-600">Descrição (opcional)</label>
                    <input
                      type="text"
                      value={card.description || ''}
                      onChange={(e) => updateCard(idx, { description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#223A41] focus:border-transparent"
                      placeholder="Breve texto abaixo do título"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      {/* Pré-visualização compacta na coluna direita */}
                      {(() => {
                        const cardColor = (config.buttonTheme === 'whatsapp' ? '#25d366' : '#223A41');
                        let effectClass = '';
                        if (card.effect && card.effect !== 'none' && card.effectEnabled) {
                          effectClass = `effect-${card.effect}`;
                          if (card.effectIntensity) effectClass += ` effect-${card.effect}-${card.effectIntensity}`;
                        }
                        const strength = typeof card.effectStrength === 'number' ? card.effectStrength : 50;
                        const duration = (card.gradientSpeed || 3000);
                        const scale = 1 + (strength / 100) * 0.08;
                        return (
                          <button
                            type="button"
                            className={`w-full mb-3 flex items-center justify-between px-4 py-4 rounded-xl transition ${effectClass} bg-[#1f2c34] hover:bg-[#223a41] text-[#e9edef] border border-[#20333a]`}
                            style={{ ['--card-color' as any]: cardColor, ['--animation-duration' as any]: `${duration}ms`, ['--pulse-scale' as any]: scale.toString(), ['--gradient-angle' as any]: card.gradientDirection || '45deg' }}
                            disabled
                          >
                            <div className="flex items-center gap-3">
                              {card.icon && <span className="text-base">{card.icon}</span>}
                              <span className="text-sm font-medium">{card.title || 'Prévia'}</span>
                            </div>
                            <ExternalLink size={14} />
                          </button>
                        );
                      })()}
                      {/* Seletor de cor por card removido: cor padrão mantida */}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600">Efeito persuasivo</label>
                      <div className="flex flex-col gap-2 mt-1">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={!!card.effectEnabled} onChange={(e) => updateCard(idx, { effectEnabled: e.target.checked })} />
                          <span className="text-xs text-gray-700">Ativar efeitos</span>
                        </div>
                        <select
                          value={card.effect === 'shine' ? 'none' : (card.effect || 'none')}
                          onChange={(e) => updateCard(idx, { effect: e.target.value as any })}
                          className="w-full text-xs px-2 py-1 border border-gray-300 rounded"
                        >
                          <option value="none">Sem efeito</option>
                          <option value="pulse">Pulsar</option>
                          <option value="gradient">Degradê</option>
                          <option value="bounce">Quicar</option>
                        </select>
                        {card.effect && card.effect !== 'none' && (
                          <div className="space-y-2">
                            <label className="block text-xs font-medium text-gray-600">Intensidade</label>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={typeof card.effectStrength === 'number' ? card.effectStrength : 50}
                              onChange={(e) => updateCard(idx, { effectStrength: Number(e.target.value) })}
                            />
                            {card.effect === 'gradient' && (
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-xs font-medium text-gray-600">Direção</label>
                                  <select
                                    value={card.gradientDirection || '45deg'}
                                    onChange={(e) => updateCard(idx, { gradientDirection: e.target.value as any })}
                                    className="w-full text-xs px-2 py-1 border border-gray-300 rounded"
                                  >
                                    <option value="45deg">45°</option>
                                    <option value="90deg">90°</option>
                                    <option value="135deg">135°</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-600">Velocidade</label>
                                  <input
                                    type="range"
                                    min={1000}
                                    max={8000}
                                    step={250}
                                    value={card.gradientSpeed || 3000}
                                    onChange={(e) => updateCard(idx, { gradientSpeed: Number(e.target.value) })}
                                  />
                                  <p className="text-[10px] text-gray-500">{(card.gradientSpeed || 3000)}ms</p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        {/* Ações */}
                        <div className="flex items-center justify-end mt-3">
                          <button onClick={() => removeCard(idx)} className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-50 transition" title="Remover card">
                            <Trash2 size={14} />
                            Remover
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div>
            <button onClick={addCard} className="inline-flex items-center gap-2 bg-[#075e54] text-white hover:bg-[#064c45] px-4 py-2 rounded-lg">
              <Plus size={16} />
              Adicionar Card
            </button>
          </div>
        </div>
      </div>

      {/* Removido bloco "Link Público" por redundância. */}
    </div>
  );
};

export default AdminMinisitePage;