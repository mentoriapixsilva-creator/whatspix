import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { AdminLayout } from './components/admin/AdminLayout';
import { Layout } from './components/Layout';
import { RequireAuth } from './components/guards/RequireAuth';
import GuestOnly from './components/guards/GuestOnly';
import { startMonitoring, collectAndReportInitialPerformance } from './services/monitoringService';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';

// Lazy loading para melhor performance
const DashboardPage = lazy(() => import('./components/DashboardPage').then(module => ({ default: module.DashboardPage })));
const ClassesPage = lazy(() => import('./components/ClassesPage').then(module => ({ default: module.ClassesPage })));
const OffersHubPage = lazy(() => import('./components/OffersHubPage').then(module => ({ default: module.OffersHubPage })));
const BotPage = lazy(() => import('./components/BotPage').then(module => ({ default: module.BotPage })));
const ProfilePage = lazy(() => import('./components/ProfilePage').then(module => ({ default: module.ProfilePage })));
const SavedPage = lazy(() => import('./components/SavedPage').then(module => ({ default: module.default })));
const AlunosPage = lazy(() => import('./components/AlunosPage').then(module => ({ default: module.AlunosPage })));
const LojaPage = lazy(() => import('./components/LojaPage').then(module => ({ default: module.LojaPage })));

// Admin Components
const AdminDashboardPage = lazy(() => import('./components/admin/AdminDashboardPage').then(module => ({ default: module.AdminDashboardPage })));
const AdminCoursesPage = lazy(() => import('./components/admin/AdminCoursesPage').then(module => ({ default: module.AdminCoursesPage })));
const AdminStudentsPage = lazy(() => import('./components/admin/AdminStudentsPage').then(module => ({ default: module.AdminStudentsPage })));
const AdminOffersPage = lazy(() => import('./components/admin/AdminOffersPage').then(module => ({ default: module.AdminOffersPage })));
const AdminBotPage = lazy(() => import('./components/admin/AdminBotPage').then(module => ({ default: module.AdminBotPage })));
const AdminMinisitePage = lazy(() => import('./components/admin/AdminMinisitePage').then(module => ({ default: module.AdminMinisitePage })));
const AdminAnalyticsPage = lazy(() => import('./components/admin/AdminAnalyticsPage').then(module => ({ default: module.AdminAnalyticsPage })));
const AdminSettingsPage = lazy(() => import('./components/admin/AdminSettingsPage').then(module => ({ default: module.AdminSettingsPage })));
const AdminStorePage = lazy(() => import('./components/admin/AdminStorePage').then(module => ({ default: module.AdminStorePage })));
const MinisitePublicPage = lazy(() => import('./components/MinisitePublicPage').then(module => ({ default: module.MinisitePublicPage })));

// Componente de loading
const PageLoader = () => (
  <div className="min-h-screen bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
      <p className="text-white mt-4">Carregando...</p>
    </div>
  </div>
);

function AppContent() {
  const { user } = useAuth();
  const location = useLocation();

  // Inicia monitoramento contínuo
  // Coleta userId e rota atual
  // Executa apenas após montagem
  // Limpa intervalo ao desmontar
  useEffect(() => {
    const stop = startMonitoring(() => ({ userId: user?.id, route: location.pathname }));
    // Coleta métricas de performance iniciais (TTFB, DCL, load, recursos)
    collectAndReportInitialPerformance(() => ({ userId: user?.id, route: location.pathname }));
    return () => stop();
  }, [user?.id, location.pathname]);

  // Não bloquear toda a aplicação com loader global durante operações de login,
  // para preservar estado local do formulário (erros, valores digitados).

  // Admin exclusivamente por email/role
  const isAdmin = user?.role === 'admin';

  return (
    <>
      <PwaInstallPrompt />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Login (somente convidados) */}
          <Route path="/auth" element={<GuestOnly><Auth /></GuestOnly>} />
          {/* Página inicial = Login (somente convidados) */}
          <Route path="/" element={<GuestOnly><Auth /></GuestOnly>} />
          {/* Loja Pública: sem Layout, acessível a todos */}
          <Route path="/loja-publica" element={<LojaPage />} />
          {/* Alias dinâmica: /l/:slug -> Loja pública (ignora slug, só para URL personalizada) */}
          <Route path="/l/:slug" element={<LojaPage />} />
          {/* Minisite público fixo em /links */}
          <Route path="/links" element={<MinisitePublicPage />} />
          {/* Rotas Admin */}
          {isAdmin && (
            <Route path="/admin" element={<RequireAuth><AdminLayout><AdminDashboardPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/courses" element={<RequireAuth><AdminLayout><AdminCoursesPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/students" element={<RequireAuth><AdminLayout><AdminStudentsPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/offers" element={<RequireAuth><AdminLayout><AdminOffersPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/store" element={<RequireAuth><AdminLayout><AdminStorePage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/bot" element={<RequireAuth><AdminLayout><AdminBotPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/minisite" element={<RequireAuth><AdminLayout><AdminMinisitePage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/analytics" element={<RequireAuth><AdminLayout><AdminAnalyticsPage /></AdminLayout></RequireAuth>} />
          )}
          {isAdmin && (
            <Route path="/admin/settings" element={<RequireAuth><AdminLayout><AdminSettingsPage /></AdminLayout></RequireAuth>} />
          )}

          {/* Redirecionar admin não logado */}
          {!isAdmin && (
            <Route path="/admin/*" element={<Navigate to="/dashboard" replace />} />
          )}

          {/* Rotas do Site autenticadas */}
          <Route path="/dashboard" element={<Layout><RequireAuth><DashboardPage /></RequireAuth></Layout>} />
          <Route path="/membros" element={<Layout><RequireAuth><ClassesPage /></RequireAuth></Layout>} />
          <Route path="/membros/curso/:courseId" element={<Layout><RequireAuth><ClassesPage /></RequireAuth></Layout>} />
          <Route path="/membros/curso/:courseId/modulo/:moduleId" element={<Layout><RequireAuth><ClassesPage /></RequireAuth></Layout>} />
          <Route path="/offers" element={<Layout><RequireAuth><OffersHubPage /></RequireAuth></Layout>} />
          <Route path="/bot" element={<Layout><RequireAuth><BotPage /></RequireAuth></Layout>} />
          <Route path="/alunos" element={<Layout><RequireAuth><AlunosPage /></RequireAuth></Layout>} />
          <Route path="/profile" element={<Layout><RequireAuth><ProfilePage /></RequireAuth></Layout>} />
          {/* Loja (aba interna): com Layout e protegida */}
          <Route path="/loja" element={<Layout><RequireAuth><LojaPage /></RequireAuth></Layout>} />
          <Route path="/salvos" element={<Layout><RequireAuth><SavedPage /></RequireAuth></Layout>} />
          {/* Qualquer rota desconhecida direciona para login */}
          <Route path="*" element={<Navigate to="/auth" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
