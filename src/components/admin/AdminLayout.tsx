import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, GraduationCap, Users, Tag, Bot, User, LogOut } from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
}

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  const location = useLocation();

  const adminTabs = [
    { id: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/admin/aulas', label: 'Aulas', icon: GraduationCap },
    { id: '/admin/alunos', label: 'Alunos', icon: Users },
    { id: '/admin/ofertas', label: 'Ofertas', icon: Tag },
    { id: '/admin/bot', label: 'Bot', icon: Bot },
    { id: '/admin/perfil', label: 'Perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Admin */}
      <header className="bg-gradient-to-r from-gray-900 to-gray-800 text-white shadow-lg sticky top-0 z-50">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center font-bold text-lg">
                A
              </div>
              <div>
                <h1 className="text-xl font-bold">Painel Admin</h1>
                <p className="text-xs text-white/70">Gil WhatsPix</p>
              </div>
            </div>

            <Link
              to="/dashboard"
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition text-sm font-medium"
            >
              <LogOut size={18} />
              Voltar ao Site
            </Link>
          </div>
        </div>

        {/* Navegação Admin */}
        <nav className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex overflow-x-auto scrollbar-hide">
              {adminTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = location.pathname === tab.id;
                return (
                  <Link
                    key={tab.id}
                    to={tab.id}
                    className={`flex items-center gap-2 px-6 py-3 font-medium whitespace-nowrap transition ${
                      isActive
                        ? 'bg-white/10 text-white border-b-2 border-red-500'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* Conteúdo */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {children}
      </main>

      {/* Footer Admin */}
      <footer className="bg-gray-900 text-white mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center">
          <p className="text-sm text-white/60">
            © 2025 Gil WhatsPix - Painel Administrativo
          </p>
        </div>
      </footer>
    </div>
  );
};
