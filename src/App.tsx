import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy, useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { Layout } from './components/Layout';
import { MigrationModal } from './components/MigrationModal';
import { useMigration } from './services/migrationService';

// Lazy loading para melhor performance
const DashboardPage = lazy(() => import('./components/DashboardPage').then(module => ({ default: module.DashboardPage })));
const ClassesPage = lazy(() => import('./components/ClassesPage').then(module => ({ default: module.ClassesPage })));
const OffersHubPage = lazy(() => import('./components/OffersHubPage').then(module => ({ default: module.OffersHubPage })));
const BotPage = lazy(() => import('./components/BotPage').then(module => ({ default: module.BotPage })));
const ProfilePage = lazy(() => import('./components/ProfilePage').then(module => ({ default: module.ProfilePage })));
const AlunosPage = lazy(() => import('./components/admin/AdminAlunosPage').then(module => ({ default: module.AdminAlunosPage })));
const LojaPage = lazy(() => import('./components/LojaPage').then(module => ({ default: module.LojaPage })));

// Admin pages - lazy loading
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(module => ({ default: module.AdminLayout })));
const AdminDashboardPage = lazy(() => import('./components/admin/AdminDashboardPage').then(module => ({ default: module.AdminDashboardPage })));
const AdminAulasPage = lazy(() => import('./components/admin/AdminAulasPage').then(module => ({ default: module.AdminAulasPage })));
const AdminAlunosPage = lazy(() => import('./components/admin/AdminAlunosPage').then(module => ({ default: module.AdminAlunosPage })));
const AdminOfertasPage = lazy(() => import('./components/admin/AdminOfertasPage').then(module => ({ default: module.AdminOfertasPage })));
const AdminBotPage = lazy(() => import('./components/admin/AdminBotPage').then(module => ({ default: module.AdminBotPage })));
const AdminPerfilPage = lazy(() => import('./components/admin/AdminPerfilPage').then(module => ({ default: module.AdminPerfilPage })));
const AdminIntegrationPage = lazy(() => import('./components/admin/AdminIntegrationPage').then(module => ({ default: module.AdminIntegrationPage })));

// Learning page (unified classes and members area)
const LearningPage = lazy(() => import('./components/LearningPage').then(module => ({ default: module.LearningPage })));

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
  const { user, profile, loading } = useAuth();
  const { hasDataToMigrate } = useMigration();
  const [showMigrationModal, setShowMigrationModal] = useState(false);

  // Verificar se há dados para migrar quando o usuário fizer login
  useEffect(() => {
    if (user && hasDataToMigrate()) {
      // Mostrar modal após um pequeno delay para garantir que tudo carregou
      const timer = setTimeout(() => {
        setShowMigrationModal(true);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [user, hasDataToMigrate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center">
        <div className="text-center">
          <img
            src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
            alt="WhatsApp Logo"
            className="w-20 h-20 rounded-full mx-auto mb-4 animate-pulse"
          />
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  // Verificar se é admin - IMPLEMENTAÇÃO SEGURA BASEADA EM PERFIL
  // Verificação múltipla: nível >= 10 OU email específico OU role/claim personalizado
  const isAdmin = (profile?.level ?? 0) >= 10 ||
                  user?.email === 'whatspix@gmail.com' ||
                  (profile?.role === 'admin') ||
                  (profile?.claims?.admin === true);

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rotas Admin - Apenas para whatspix@gmail.com */}
          {isAdmin ? (
            <>
              <Route path="/admin" element={<AdminLayout><AdminDashboardPage /></AdminLayout>} />
              <Route path="/admin/aulas" element={<AdminLayout><AdminAulasPage /></AdminLayout>} />
              <Route path="/admin/alunos" element={<AdminLayout><AdminAlunosPage /></AdminLayout>} />
              <Route path="/admin/ofertas" element={<AdminLayout><AdminOfertasPage /></AdminLayout>} />
              <Route path="/admin/bot" element={<AdminLayout><AdminBotPage /></AdminLayout>} />
              <Route path="/admin/perfil" element={<AdminLayout><AdminPerfilPage /></AdminLayout>} />
              <Route path="/admin/integracao" element={<AdminLayout><AdminIntegrationPage /></AdminLayout>} />
            </>
          ) : (
            <Route path="/admin/*" element={<Navigate to="/dashboard" replace />} />
          )}

          {/* Rotas do Site */}
          <Route path="/" element={<Layout><Navigate to="/dashboard" replace /></Layout>} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/membros" element={<Layout><LearningPage /></Layout>} />
          <Route path="/offers" element={<Layout><OffersHubPage /></Layout>} />
          <Route path="/bot" element={<Layout><BotPage /></Layout>} />
          <Route path="/alunos" element={<Layout><AdminAlunosPage /></Layout>} />
          <Route path="/loja" element={<Layout><LojaPage /></Layout>} />
          <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
      
      {/* Modal de Migração */}
      <MigrationModal
        isOpen={showMigrationModal}
        onClose={() => setShowMigrationModal(false)}
      />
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
