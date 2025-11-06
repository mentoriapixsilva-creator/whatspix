import { ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, GraduationCap, Tag, User, Bot, ShoppingCart, Bookmark, Users, MoreHorizontal, X } from 'lucide-react';
import { WhatsAppSidebar } from './WhatsAppSidebar';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const mainTabs = [
    { id: '/dashboard', label: 'Início', icon: Home },
    { id: '/membros', label: 'Aulas', icon: GraduationCap },
    { id: '/offers', label: 'Ofertas', icon: Tag },
    { id: '/loja', label: 'Loja', icon: ShoppingCart },
    { id: '/salvos', label: 'Salvos', icon: Bookmark },
    { id: '/bot', label: 'Bot', icon: Bot },
    { id: '/alunos', label: 'Alunos', icon: Users },
    { id: '/profile', label: 'Perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e5ddd5] to-[#f0f0f0] pb-20 md:pb-0 flex">
      {/* Sidebar - Desktop FIXA */}
      <div className="hidden md:block fixed left-0 top-0 h-full z-30">
        <WhatsAppSidebar />
      </div>

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-80">
        {/* Header Mobile - Simplificado */}
        <header className="bg-[#075e54] text-white shadow-lg sticky top-0 z-40 md:hidden">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
                  alt="WhatsApp Logo"
                  className="w-10 h-10 rounded-full object-cover"
                  loading="lazy"
                />
                <div>
                  <h1 className="text-xl font-bold">Gil WhatsPix</h1>
                  <p className="text-xs text-white/70">WhatsApp Marketing</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="px-4 py-4 md:py-6 flex-1">
          {children}
        </main>

        {/* Navegação Inferior - Mobile (Estilo WhatsApp) - mobile-first */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-bottom">
          <div className="flex items-center justify-start overflow-x-auto scrollbar-hide scroll-snap-x px-2 gap-1">
            {mainTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = location.pathname === tab.id;
              return (
                <Link
                  key={tab.id}
                  to={tab.id}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center py-2.5 px-3 min-w-[64px] transition-colors scroll-snap-align-start relative ${
                    isActive ? 'text-[#075e54]' : 'text-gray-500'
                  }`}
                >
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} className="sm:size-[22px]" />
                  <span className={`text-[10px] mt-1 ${
                    isActive ? 'font-semibold' : 'font-normal'
                  }`}>
                    {tab.label}
                  </span>
                  {isActive && (
                    <span className="absolute -top-0.5 h-0.5 w-5 bg-[#075e54] rounded-full" />
                  )}
                </Link>
              );
            })}
            {/* Botão "Mais" para telas estreitas */}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className="flex flex-col items-center justify-center py-2.5 px-3 min-w-[64px] transition-colors scroll-snap-align-start text-gray-600"
            >
              <MoreHorizontal size={22} />
              <span className="text-[10px] mt-1">Mais</span>
            </button>
          </div>
          {/* Menu de todas as abas (sheet) */}
          {moreOpen && (
            <div className="fixed inset-0 z-[60] md:hidden">
              <div className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
              <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl safe-area-bottom">
                <div className="flex items-center justify-between px-4 pt-4">
                  <h3 className="text-sm font-semibold text-gray-900">Todas as abas</h3>
                  <button onClick={() => setMoreOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                    <X size={18} />
                  </button>
                </div>
                <div className="px-4 pb-4 grid grid-cols-4 gap-3 mt-2">
                  {mainTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = location.pathname === tab.id;
                    return (
                      <Link
                        key={`more-${tab.id}`}
                        to={tab.id}
                        onClick={() => setMoreOpen(false)}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs ${isActive ? 'border-[#075e54] text-[#075e54]' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                      >
                        <Icon size={20} />
                        <span className="mt-2 truncate max-w-[72px]">{tab.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </nav>

        {/* Footer - Apenas Desktop */}
        <footer className="hidden md:block bg-[#075e54] text-white mt-12">
          <div className="px-4 py-6 text-center">
            <p className="text-sm text-white/80">
              © 2025 Gil WhatsPix - Comunidade de WhatsApp Marketing
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};
