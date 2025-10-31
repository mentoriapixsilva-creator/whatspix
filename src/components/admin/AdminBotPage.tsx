import { useState } from 'react';
import { Bot, ExternalLink, Video, Save } from 'lucide-react';

export const AdminBotPage = () => {
  const [botLink, setBotLink] = useState('https://wa.me/5511999999999');
  const [botTitle, setBotTitle] = useState('BotPro - Automação WhatsApp');
  const [videoUrl, setVideoUrl] = useState('https://www.youtube.com/embed/dQw4w9WgXcQ');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    // Aqui você salvaria no backend
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Gerenciar Bot</h2>
        <p className="text-gray-600 mt-1">Configure o link e tutorial do bot</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Configurações do Bot */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Bot size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Configurações do Bot</h3>
                <p className="text-white/80 text-sm">Link de referência</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Título do Bot
              </label>
              <input
                type="text"
                value={botTitle}
                onChange={(e) => setBotTitle(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                placeholder="Ex: BotPro - Automação WhatsApp"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Link do Bot (WhatsApp)
              </label>
              <input
                type="text"
                value={botLink}
                onChange={(e) => setBotLink(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                placeholder="https://wa.me/..."
              />
              <p className="text-xs text-gray-500 mt-2">
                💡 Use o formato: https://wa.me/5511999999999
              </p>
            </div>

            <a
              href={botLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg font-medium transition"
            >
              <ExternalLink size={18} />
              Testar Link
            </a>

            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <p className="text-sm text-purple-800">
                <strong>📱 Info:</strong> Este link será exibido para os alunos adicionarem o bot no WhatsApp
              </p>
            </div>
          </div>
        </div>

        {/* Card Vídeo Tutorial */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-red-600 to-pink-600 p-6 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Video size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Vídeo Tutorial</h3>
                <p className="text-white/80 text-sm">Como usar o bot</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                URL do Vídeo (YouTube Embed)
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none transition"
                placeholder="https://www.youtube.com/embed/VIDEO_ID"
              />
              <p className="text-xs text-gray-500 mt-2">
                💡 Use o formato embed para visualização profissional
              </p>
            </div>

            {/* Preview do Vídeo */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Preview:</p>
              <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                {videoUrl && videoUrl.includes('youtube.com/embed') ? (
                  <iframe
                    src={videoUrl}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title="Tutorial do Bot"
                  ></iframe>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Video size={48} className="text-gray-600" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Botão Salvar */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className={`flex items-center gap-2 px-8 py-3 rounded-lg font-medium transition ${
            saved
              ? 'bg-green-500 text-white'
              : 'bg-gradient-to-r from-[#075e54] to-[#128c7e] text-white hover:shadow-lg'
          }`}
        >
          {saved ? (
            <>
              <Save size={20} />
              Salvo com Sucesso!
            </>
          ) : (
            <>
              <Save size={20} />
              Salvar Configurações
            </>
          )}
        </button>
      </div>

      {/* Preview Final */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Preview da Página do Usuário</h3>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header Preview */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-8 text-white">
              <div className="flex items-center gap-3 mb-2">
                <Bot size={32} />
                <h2 className="text-3xl font-bold">{botTitle}</h2>
              </div>
              <p className="text-white/90 text-lg">
                Adicione nosso bot e automatize seu WhatsApp Business
              </p>
            </div>

            {/* Link Preview */}
            <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Adicionar Bot no WhatsApp</h3>
              <a
                href={botLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#25d366] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#128c7e] transition"
              >
                <Bot size={20} />
                Adicionar Bot
              </a>
            </div>

            {/* Video Preview */}
            {videoUrl && (
              <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
                <h3 className="font-bold text-gray-900 mb-4">Como Usar o Bot</h3>
                <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                  {videoUrl.includes('youtube.com/embed') ? (
                    <iframe
                      src={videoUrl}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title="Tutorial"
                    ></iframe>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video size={48} className="text-gray-600" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
