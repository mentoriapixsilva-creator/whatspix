import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  GraduationCap,
  Tag,
  Bot,
  User,
  Search,
  Users,
  ShoppingCart,
  Settings,
  Bookmark,
  LogOut
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface SidebarTab {
  id: string;
  label: string;
  icon: any;
  avatarColor: string;
  unreadCount?: number;
}

interface WhatsAppSidebarProps {
  // Props removidos: unreadNotifications no longer needed
}

export const WhatsAppSidebar = ({  }: WhatsAppSidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  // Verificar se é admin: exclusivamente por role/email (definido no AuthContext)
  const isAdmin = user?.role === 'admin';

  const tabs: SidebarTab[] = [
    {
      id: '/dashboard',
      label: 'Início',
      icon: Home,
      avatarColor: 'bg-blue-500'
    },
    {
      id: '/membros',
      label: 'Aulas',
      icon: GraduationCap,
      avatarColor: 'bg-orange-500'
    },
    {
      id: '/offers',
      label: 'Ofertas',
      icon: Tag,
      avatarColor: 'bg-red-500'
    },
    {
      id: '/loja',
      label: 'Loja',
      icon: ShoppingCart,
      avatarColor: 'bg-emerald-500'
    },
    {
      id: '/salvos',
      label: 'Salvos',
      icon: Bookmark,
      avatarColor: 'bg-teal-500'
    },
    {
      id: '/bot',
      label: 'Bot',
      icon: Bot,
      avatarColor: 'bg-gray-600'
    },
    {
      id: '/alunos',
      label: 'Alunos',
      icon: Users,
      avatarColor: 'bg-purple-600'
    },
    {
      id: '/profile',
      label: profile?.display_name || user?.email || 'Perfil',
      icon: User,
      avatarColor: 'bg-gradient-to-br from-[#25d366] to-[#128c7e]'
    }
  ];

  // Adicionar admin se for admin
  if (isAdmin) {
    tabs.push({
      id: '/admin',
      label: 'Admin',
      icon: User,
      avatarColor: 'bg-rose-600'
    });
  }

  // Descrições personalizadas para cada aba
  const tabDescriptions: { [key: string]: string } = {
    '/dashboard': 'Ver início',
    '/membros': 'Ver aulas disponíveis',
    '/offers': 'Ver ofertas',
    '/loja': 'Compre sua oferta',
    '/salvos': 'Itens marcados como salvos',
    '/bot': 'Como usar o bot',
    '/alunos': 'Resultados',
    '/profile': 'Seu perfil',
    '/admin': 'Painel administrativo'
  };

  return (
    <div className="w-80 bg-[#f0f2f5] border-r border-gray-200 h-screen flex flex-col">
      {/* Header da Sidebar */}
      <div className="bg-[#075e54] text-white p-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <img
            src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
            alt="WhatsApp Logo"
            className="w-10 h-10 rounded-full object-cover"
            loading="lazy"
          />
          <div>
            <h2 className="text-lg font-semibold">Gil WhatsPix</h2>
            <p className="text-xs text-white/70">Comunidade WhatsApp</p>
          </div>
        </div>

        {/* Barra de busca */}
        <div className="mt-4 relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar conversas..."
            className="w-full bg-white/10 text-white placeholder-white/50 rounded-lg py-2 pl-10 pr-4 text-sm border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
          />
        </div>
      </div>

      {/* Lista de Conversas/Abas */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname === tab.id;

            return (
              <Link
                key={tab.id}
                to={tab.id}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-100 ${
                  isActive ? 'bg-[#e1f5fe] border-l-4 border-[#25d366]' : ''
                }`}
              >
                {/* Avatar do contato */}
                <div className={`w-12 h-12 ${tab.avatarColor} rounded-full flex items-center justify-center flex-shrink-0 relative`}>
                  <Icon size={20} className="text-white" />
                  {/* Indicador online */}
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#25d366] border-2 border-white rounded-full"></div>
                </div>

                {/* Informações da conversa */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className={`font-medium truncate ${
                      isActive ? 'text-[#25d366]' : 'text-gray-900'
                    }`}>
                      {tab.label}
                    </h3>
                    {/* Timestamp simulado */}
                    <span className="text-xs text-gray-500">
                      {new Date().toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  {/* Última mensagem */}
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-sm text-gray-500 truncate">
                      {isActive ? 'Página atual' : (tabDescriptions[tab.id] || `Ver ${tab.label.toLowerCase()}`)}
                    </p>

                    {/* Badge de notificações */}
                    {tab.unreadCount && tab.unreadCount > 0 && (
                      <span className="bg-[#25d366] text-white text-xs font-bold px-2 py-1 rounded-full min-w-[20px] text-center">
                        {tab.unreadCount > 99 ? '99+' : tab.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Footer da Sidebar */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 flex-shrink-0 space-y-2">
        {user && (
          <>
            {isAdmin && (() => {
              const settingsTarget = '/admin/settings';
              const isActive = location.pathname.startsWith(settingsTarget);
              return (
                <Link
                  to={settingsTarget}
                  title="Abrir Configurações"
                  className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                    isActive ? 'bg-[#e1f5fe]' : 'hover:bg-gray-100'
                  }`}
                >
                  <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center">
                    <Settings size={16} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">Configurações</p>
                  </div>
                </Link>
              );
            })()}
            <button
              onClick={() => { signOut(); navigate('/'); }}
              title="Sair"
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
            >
              <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                <LogOut size={16} className="text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Sair</p>
              </div>
            </button>
          </>
        )}
      </div>
    </div>
  );
};