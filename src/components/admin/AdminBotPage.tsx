import { useEffect, useState } from 'react';
import { Bot, ExternalLink, Video, Save, Link2 } from 'lucide-react';
import { appSettingsService } from '../../services/supabaseService';
import EmbedHtmlPlayer from '../EmbedHtmlPlayer';

interface BotConfig {
  description?: string;
  videoUrl?: string;
  botLink?: string;
  embedHtml?: string;
}

export const AdminBotPage = () => {
  const [botConfig, setBotConfig] = useState<BotConfig>({});
  const [sourceType, setSourceType] = useState<'link' | 'embed'>('link');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const cfg = await appSettingsService.getSetting<BotConfig>('bot_config');
      const safe = cfg || {};
      setBotConfig(safe);
      // Determinar tipo de fonte inicial
      if (safe.embedHtml && safe.embedHtml.trim()) {
        setSourceType('embed');
      } else {
        setSourceType('link');
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[200px] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header simples */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Bot size={32} />
          <h2 className="text-3xl font-bold">Bot - Configuração</h2>
        </div>
        <p className="text-white/90 text-lg">Configure a URL do vídeo e o link do bot</p>
      </div>

      {/* Formulário compacto de configuração */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        {feedback && (
          <div className="mb-4 rounded-lg p-3 bg-green-100 text-green-700">{feedback}</div>
        )}
        <div className="flex items-center gap-3 mb-4">
          <Video size={24} className="text-red-600" />
          <h3 className="text-xl font-bold text-gray-900">Vídeo de Configuração</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fonte do vídeo</label>
            <div className="flex items-center gap-4 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={sourceType === 'link'} onChange={() => setSourceType('link')} />
                <span>Link do YouTube</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={sourceType === 'embed'} onChange={() => setSourceType('embed')} />
                <span>Embed (HTML)</span>
              </label>
            </div>
            {sourceType === 'link' ? (
              <>
                <label className="block text-sm font-medium text-gray-700">URL do vídeo</label>
                <input
                  type="url"
                  value={botConfig.videoUrl || ''}
                  onChange={(e) => setBotConfig(prev => ({ ...prev, videoUrl: e.target.value, embedHtml: '' }))}
                  placeholder="https://www.youtube.com/watch?v=VIDEO_ID ou https://youtu.be/VIDEO_ID"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Cole o link do YouTube (watch ou youtu.be). Converteremos para embed automaticamente na página pública.</p>
              </>
            ) : (
              <>
                <label className="block text-sm font-medium text-gray-700">Código Embed (HTML)</label>
                <textarea
                  value={botConfig.embedHtml || ''}
                  onChange={(e) => setBotConfig(prev => ({ ...prev, embedHtml: e.target.value, videoUrl: '' }))}
                  placeholder="Cole o snippet HTML completo do player (iframe/script)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent h-32"
                />
                <p className="text-xs text-gray-500 mt-1">Aceita snippets completos (iframe/script). Vamos normalizar atributos para carregar com segurança.</p>
              </>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Link do bot (WhatsApp)</label>
            <input
              type="text"
              value={botConfig.botLink || ''}
              onChange={(e) => setBotConfig(prev => ({ ...prev, botLink: e.target.value }))}
              placeholder="Ex.: https://wa.me/5599999999999 ou apenas o número"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">Aceita número puro; será convertido para wa.me automaticamente.</p>
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700">Descrição (opcional)</label>
          <input
            type="text"
            value={botConfig.description || ''}
            onChange={(e) => setBotConfig(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Breve texto usado na página do usuário"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
          />
        </div>

        {/* Preview do vídeo */}
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-2">
            <Video size={18} className="text-gray-700" />
            <span className="text-sm font-medium text-gray-700">Preview do vídeo</span>
          </div>
          <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden border border-gray-200">
            {(() => {
              // Prioridade para embed HTML quando selecionado
              const embed = (botConfig.embedHtml || '').trim();
              const url = (botConfig.videoUrl || '').trim();
              if (sourceType === 'embed' && embed) {
                return <EmbedHtmlPlayer html={embed} className="w-full h-full" />;
              }
              if (!url) {
                return (
                  <div className="w-full h-full flex items-center justify-center text-white/70">
                    Sem vídeo configurado
                  </div>
                );
              }
              const isYouTube = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/.test(url);
              if (isYouTube) {
                let videoId = '';
                if (url.includes('youtube.com/watch?v=')) {
                  videoId = url.split('v=')[1]?.split('&')[0] || '';
                } else if (url.includes('youtu.be/')) {
                  videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
                } else if (url.includes('youtube.com/embed/')) {
                  videoId = url.split('embed/')[1]?.split('?')[0] || '';
                }
                const embedSrc = videoId ? `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&controls=1` : url;
                return (
                  <iframe
                    src={embedSrc}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title="Preview do vídeo"
                  ></iframe>
                );
              }
              return (
                <iframe
                  src={url}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="Preview do vídeo"
                ></iframe>
              );
            })()}
          </div>
          <p className="text-xs text-gray-500 mt-2">O preview usa o conteúdo atual dos campos acima.</p>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={async () => {
              setSaving(true);
              try {
                const trimmedVideo = (botConfig.videoUrl || '').trim();
                const digits = (botConfig.botLink || '').replace(/\D/g, '');
                const botLink = digits ? `https://wa.me/${digits}` : (botConfig.botLink || '').trim();
                const sanitizeEmbedForStorage = (html: string): string => {
                  if (!html) return '';
                  let cleaned = html;
                  cleaned = cleaned.replace(/src\s*=\s*"\s*`([^`]+)`\s*"/g, 'src="$1"');
                  cleaned = cleaned.replace(/src\s*=\s*'\s*`([^`]+)`\s*'/g, "src='$1'");
                  cleaned = cleaned.replace(/src\s*=\s*`([^`]+)`/g, 'src="$1"');
                  cleaned = cleaned.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (_m, inner) => {
                    let code = String(inner || '');
                    code = code.replace(/\.src\s*=\s*"\s*`([^`]+)`\s*"/g, '.src="$1"');
                    code = code.replace(/\.src\s*=\s*'\s*`([^`]+)`\s*'/g, ".src='$1'");
                    code = code.replace(/\.src\s*=\s*`([^`]+)`/g, '.src="$1"');
                    return `<script>${code}<\/script>`;
                  });
                  return cleaned;
                };
                const payload: BotConfig = {
                  videoUrl: sourceType === 'embed' ? '' : trimmedVideo,
                  embedHtml: sourceType === 'embed' ? sanitizeEmbedForStorage((botConfig.embedHtml || '').trim()) : undefined,
                  botLink,
                  description: (botConfig.description || '').trim()
                };
                await appSettingsService.setSetting('bot_config', payload);
                setFeedback('Configuração salva com sucesso.');
                setTimeout(() => setFeedback(null), 2500);
              } catch (err) {
                console.error('Erro ao salvar bot_config:', err);
                setFeedback('Não foi possível salvar. Tente novamente.');
                setTimeout(() => setFeedback(null), 2500);
              } finally {
                setSaving(false);
              }
            }}
            disabled={saving}
            className="flex items-center gap-2 bg-purple-600 text-white px-5 py-2 rounded-lg hover:bg-purple-700 transition disabled:opacity-60"
          >
            <Save size={18} />
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};