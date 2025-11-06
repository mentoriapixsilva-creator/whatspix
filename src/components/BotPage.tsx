import { useEffect, useState } from 'react';
import { Bot, ExternalLink, Video } from 'lucide-react';
import { appSettingsService } from '../services/supabaseService';
import EmbedHtmlPlayer from './EmbedHtmlPlayer';

export const BotPage = () => {
  const [botLink, setBotLink] = useState('https://wa.me/');
  const [videoUrl, setVideoUrl] = useState('');
  const [embedHtml, setEmbedHtml] = useState('');

  useEffect(() => {
    const load = async () => {
      const cfg = await appSettingsService.getSetting<{ botLink?: string; videoUrl?: string; embedHtml?: string }>('bot_config');
      if (cfg) {
        setBotLink(cfg.botLink || 'https://wa.me/');
        setVideoUrl(cfg.videoUrl || '');
        setEmbedHtml(cfg.embedHtml || '');
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <Bot size={32} />
          <h2 className="text-3xl font-bold">BotPro - Tutorial Completo</h2>
        </div>
        <p className="text-white/90 text-lg">
          Aprenda a configurar e usar nosso bot de WhatsApp Business
        </p>
      </div>

      {/* Vídeo Tutorial */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center gap-3 mb-6">
          <Video size={28} className="text-red-600" />
          <h3 className="text-2xl font-bold text-gray-900">Vídeo Tutorial Completo</h3>
        </div>
        
        <div className="aspect-video bg-gray-900 rounded-xl overflow-hidden shadow-2xl mb-6">
          {(() => {
            // Prioridade: EMBED HTML completo
            if (embedHtml && embedHtml.trim()) {
              return <EmbedHtmlPlayer html={embedHtml} className="w-full h-full" />;
            }
            const url = (videoUrl || '').trim();
            if (!url) {
              return (
                <div className="w-full h-full flex items-center justify-center text-white/70">
                  Vídeo não configurado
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
                  title="Tutorial do BotPro"
                ></iframe>
              );
            }
            return (
              <iframe
                src={url}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Tutorial do BotPro"
              ></iframe>
            );
          })()}
        </div>
      </div>

      {/* CTA Bot */}

      {/* Card Adicionar Bot */}
      <div className="bg-gradient-to-r from-[#25d366] to-[#128c7e] rounded-xl p-8 text-white">
        <div className="text-center">
          <Bot size={48} className="mx-auto mb-4" />
          <h3 className="text-2xl font-bold mb-4">Pronto para começar?</h3>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Acesse o BotPro e comece com 7 dias grátis agora mesmo!
          </p>
          <a
            href={botLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white text-[#075e54] px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-100 transition shadow-lg hover:shadow-xl"
          >
            <Bot size={24} />
            Acessar BotPro com 7 dias grátis agora
            <ExternalLink size={20} />
          </a>
        </div>
      </div>
    </div>
  );
};