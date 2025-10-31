import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { Auth } from './components/Auth'; // Importação adicionada

// Lazy loading para melhor performance
const DashboardPage = lazy(() => import('./components/DashboardPage').then(module => ({ default: module.DashboardPage })));
const ClassesPage = lazy(() => import('./components/ClassesPage').then(module => ({ default: module.ClassesPage })));
const OffersHubPage = lazy(() => import('./components/OffersHubPage').then(module => ({ default: module.OffersHubPage })));
const BotPage = lazy(() => import('./components/BotPage').then(module => ({ default: module.BotPage })));
const ProfilePage = lazy(() => import('./components/ProfilePage').then(module => ({ default: module.ProfilePage })));
const AlunosPage = lazy(() => import('./components/AlunosPage').then(module => ({ default: module.AlunosPage })));
const LojaPage = lazy(() => import('./components/LojaPage').then(module => ({ default: module.LojaPage })));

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
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Auth />;
  }

  // Verificar se é admin
  const isAdmin = user.role === 'admin';

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rotas Admin - Apenas para admin */}
          {isAdmin ? (
            <>
              <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
            </>
          ) : (
            <Route path="/admin/*" element={<Navigate to="/dashboard" replace />} />
          )}

          {/* Rotas do Site */}
          <Route path="/" element={<Layout><Navigate to="/dashboard" replace /></Layout>} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/membros" element={<Layout><ClassesPage /></Layout>} />
          <Route path="/offers" element={<Layout><OffersHubPage /></Layout>} />
          <Route path="/bot" element={<Layout><BotPage /></Layout>} />
          <Route path="/alunos" element={<Layout><AlunosPage /></Layout>} />
          <Route path="/loja" element={<Layout><LojaPage /></Layout>} />
          <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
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