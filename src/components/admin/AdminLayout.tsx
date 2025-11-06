import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  ShoppingCart,
  Bot,
  Settings,
  BarChart3,
  LogOut,
  Home,
  Menu,
  X,
  Link2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useState } from 'react';

interface AdminLayoutProps {
  children: ReactNode;
}

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    // Início
    {
      id: '/admin',
      label: 'Dashboard',
      icon: LayoutDashboard,
      description: 'Visão geral'
    },
    // Aulas
    {
      id: '/admin/courses',
      label: 'Aulas',
      icon: GraduationCap,
      description: 'Gerenciar aulas'
    },
    // Ofertas
    {
      id: '/admin/offers',
      label: 'Ofertas',
      icon: ShoppingCart,
      description: 'Gerenciar ofertas'
    },
    // Loja
    {
      id: '/admin/store',
      label: 'Loja',
      icon: ShoppingCart,
      description: 'Publicar na loja'
    },
    // Bot
    {
      id: '/admin/bot',
      label: 'Bot',
      icon: Bot,
      description: 'Configurar bot'
    },
    // Links (novo)
    {
      id: '/admin/minisite',
      label: 'Links',
      icon: Link2,
      description: 'Página de links'
    },
    // Alunos (após Bot, para padronizar posição)
    {
      id: '/admin/students',
      label: 'Alunos',
      icon: Users,
      description: 'Gerenciar alunos'
    },
    // Analytics
    {
      id: '/admin/analytics',
      label: 'Analytics',
      icon: BarChart3,
      description: 'Ver relatórios'
    },
    // Configurações
    {
      id: '/admin/settings',
      label: 'Configurações',
      icon: Settings,
      description: 'Configurações gerais'
    }
  ];

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="bg-white p-3 rounded-lg shadow-lg hover:shadow-xl transition"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar - FIXA */}
      <div className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:inset-0 lg:fixed lg:top-0 lg:left-0 lg:h-full ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <LayoutDashboard size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold">Painel Admin</h1>
                <p className="text-white/80 text-sm">Gil WhatsPix</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.id;
              
              return (
                <Link
                  key={item.id}
                  to={item.id}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                    isActive
                      ? 'bg-purple-100 text-purple-700 border-l-4 border-purple-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={20} />
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="text-xs text-gray-500">{item.description}</p>
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <div className="space-y-2">
              <Link
                to="/dashboard"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 transition"
              >
                <Home size={20} />
                <span>Voltar ao Site</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={20} />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-20">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {menuItems.find(item => item.id === location.pathname)?.label || 'Admin'}
                </h1>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                  <p className="text-xs text-gray-500">Administrador</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};