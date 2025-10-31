import { useState, useEffect } from 'react';
import { Bot, Save, Plus, Trash2, MessageSquare, Settings, Zap, Edit, X, Video, Upload } from 'lucide-react';

interface BotMessage {
  id: string;
  trigger: string;
  response: string;
  category: string;
  active: boolean;
}

interface BotConfig {
  description: string;
  videoUrl: string;
}

export const AdminBotPage = () => {
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [botConfig, setBotConfig] = useState<BotConfig>({
    description: '',
    videoUrl: ''
  });
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState({ trigger: '', response: '', category: 'general' });
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingConfig, setEditingConfig] = useState<BotConfig>({
    description: '',
    videoUrl: ''
  });

  useEffect(() => {
    // Mock data para demonstração
    const mockMessages: BotMessage[] = [
      {
        id: '1',
        trigger: 'olá',
        response: 'Olá! Seja bem-vindo à Gil WhatsPix. Como posso ajudar?',
        category: 'saudacao',
        active: true
      },
      {
        id: '2',
        trigger: 'cursos',
        response: 'Temos vários cursos disponíveis! Você pode acessar todos em nossa área de membros.',
        category: 'cursos',
        active: true
      },
      {
        id: '3',
        trigger: 'preço',
        response: 'Nossos cursos têm preços acessíveis a partir de R$ 97,00. Quer conhecer mais?',
        category: 'vendas',
        active: true
      }
    ];

    const mockConfig: BotConfig = {
      description: 'O BotPro é uma ferramenta poderosa de automação para WhatsApp Business que permite criar respostas automáticas, gerenciar funis de vendas e oferecer suporte 24/7 para seus clientes.',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    };

    setTimeout(() => {
      setMessages(mockMessages);
      setBotConfig(mockConfig);
      setLoading(false);
    }, 1000);
  }, []);

  const handleAddMessage = () => {
    if (newMessage.trigger && newMessage.response) {
      const message: BotMessage = {
        id: Date.now().toString(),
        ...newMessage,
        active: true
      };
      setMessages([...messages, message]);
      setNewMessage({ trigger: '', response: '', category: 'general' });
    }
  };

  const handleToggleMessage = (id: string) => {
    setMessages(messages.map(msg => 
      msg.id === id ? { ...msg, active: !msg.active } : msg
    ));
  };

  const handleDeleteMessage = (id: string) => {
    setMessages(messages.filter(msg => msg.id !== id));
  };

  const handleSaveConfig = () => {
    setBotConfig(editingConfig);
    setShowConfigModal(false);
  };

  const openConfigModal = () => {
    setEditingConfig(botConfig);
    setShowConfigModal(true);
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
          <h1 className="text-2xl font-bold text-gray-900">Configurar Bot</h1>
          <p className="text-gray-600">Gerencie as respostas automáticas e configurações do bot</p>
        </div>
        <button className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition">
          <Save size={20} />
          Salvar Configurações
        </button>
      </div>

      {/* Bot Status */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <Bot size={32} className="text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Status do Bot</h2>
              <p className="text-gray-600">O bot está online e funcionando normalmente</p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
              ● Online
            </span>
            <p className="text-sm text-gray-500 mt-1">Última atualização: 2 min atrás</p>
          </div>
        </div>
      </div>

      {/* Bot Configuration */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Settings size={20} />
            Configurações do Bot
          </h2>
          <button
            onClick={openConfigModal}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Edit size={16} />
            Editar Configuração
          </button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Descrição</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              {botConfig.description}
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Vídeo Tutorial</h3>
            <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
              <iframe
                src={botConfig.videoUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Como usar o Bot"
              ></iframe>
            </div>
          </div>
        </div>
      </div>

      {/* Add New Message */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Plus size={20} />
          Nova Mensagem Automática
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Gatilho</label>
            <input
              type="text"
              placeholder="Ex: olá, oi, eai"
              value={newMessage.trigger}
              onChange={(e) => setNewMessage({ ...newMessage, trigger: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Resposta</label>
            <input
              type="text"
              placeholder="Resposta automática"
              value={newMessage.response}
              onChange={(e) => setNewMessage({ ...newMessage, response: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
            <select
              value={newMessage.category}
              onChange={(e) => setNewMessage({ ...newMessage, category: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            >
              <option value="general">Geral</option>
              <option value="saudacao">Saudação</option>
              <option value="cursos">Cursos</option>
              <option value="vendas">Vendas</option>
              <option value="suporte">Suporte</option>
            </select>
          </div>
        </div>
        <button
          onClick={handleAddMessage}
          className="mt-4 flex items-center gap-2 bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus size={16} />
          Adicionar Mensagem
        </button>
      </div>

      {/* Messages List */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare size={20} />
            Mensagens Configuradas
          </h2>
        </div>
        <div className="divide-y divide-gray-200">
          {messages.map((message) => (
            <div key={message.id} className="p-6 hover:bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-2">
                    <span className="font-medium text-gray-900">Gatilho:</span>
                    <code className="bg-gray-100 px-2 py-1 rounded text-sm">{message.trigger}</code>
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {message.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-gray-900">Resposta:</span>
                    <p className="text-gray-700">{message.response}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleMessage(message.id)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition ${
                      message.active
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    {message.active ? 'Ativo' : 'Inativo'}
                  </button>
                  <button
                    onClick={() => handleDeleteMessage(message.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Zap size={20} />
          Ações Rápidas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all">
            <Settings size={24} className="text-purple-600 mb-2" />
            <h3 className="font-medium text-gray-900">Configurações Avançadas</h3>
            <p className="text-sm text-gray-600">Personalize configurações do bot</p>
          </button>
          <button className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all">
            <MessageSquare size={24} className="text-purple-600 mb-2" />
            <h3 className="font-medium text-gray-900">Testar Bot</h3>
            <p className="text-sm text-gray-600">Teste as respostas do bot</p>
          </button>
          <button className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all">
            <Zap size={24} className="text-purple-600 mb-2" />
            <h3 className="font-medium text-gray-900">Estatísticas</h3>
            <p className="text-sm text-gray-600">Veja o desempenho do bot</p>
          </button>
        </div>
      </div>

      {/* Config Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Configurar Bot</h3>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição do Bot</label>
                <textarea
                  value={editingConfig.description}
                  onChange={(e) => setEditingConfig({ ...editingConfig, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descreva como o bot funciona e seus principais recursos..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">URL do Vídeo Tutorial (Embed)</label>
                <input
                  type="text"
                  value={editingConfig.videoUrl}
                  onChange={(e) => setEditingConfig({ ...editingConfig, videoUrl: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="https://www.youtube.com/embed/VIDEO_ID"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use o link de embed do YouTube para o vídeo tutorial
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveConfig}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Salvar Configuração
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};