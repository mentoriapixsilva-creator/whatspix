import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, GraduationCap, Tag, User, Bot, Users, ShoppingCart, BookOpen } from 'lucide-react';
import { WhatsAppSidebar } from './WhatsAppSidebar';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();

  const mainTabs = [
    { id: '/dashboard', label: 'Início', icon: Home },
    { id: '/membros', label: 'Membros', icon: Users },
    { id: '/aulas', label: 'Aulas', icon: GraduationCap },
    { id: '/offers', label: 'Ofertas', icon: Tag },
    { id: '/bot', label: 'Bot', icon: Bot },
    { id: '/alunos', label: 'Alunos', icon: Users },
    { id: '/loja', label: 'Loja', icon: ShoppingCart },
    { id: '/profile', label: 'Perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e5ddd5] to-[#f0f0f0] pb-20 md:pb-0 flex">
      {/* Sidebar - Desktop */}
      <div className="hidden md:block">
        <WhatsAppSidebar />
      </div>

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Mobile - Simplificado */}
        <header className="bg-[#075e54] text-white shadow-lg sticky top-0 z-40 md:hidden">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
                  alt="WhatsApp Logo"
                  className="w-10 h-10 rounded-full object-cover"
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

        {/* Navegação Inferior - Mobile (Estilo WhatsApp) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-bottom">
          <div className="flex items-center justify-around">
            {mainTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = location.pathname === tab.id;
              return (
                <Link
                  key={tab.id}
                  to={tab.id}
                  className={`flex flex-col items-center justify-center py-2 px-3 min-w-[60px] transition-colors ${
                    isActive ? 'text-[#075e54]' : 'text-gray-500'
                  }`}
                >
                  <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                  <span className={`text-xs mt-1 ${
                    isActive ? 'font-semibold' : 'font-normal'
                  }`}>
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </div>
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
