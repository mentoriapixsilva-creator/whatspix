import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useMigration } from '../services/migrationService';
import { AlertCircle, CheckCircle, Loader2, X, Database, ArrowRight } from 'lucide-react';

interface MigrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MigrationModal = ({ isOpen, onClose }: MigrationModalProps) => {
  const { user } = useAuth();
  const { hasDataToMigrate, migrateAll, getMigrationStatus } = useMigration();
  
  const [migrationStatus, setMigrationStatus] = useState<any>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<{ success: boolean; errors: string[] } | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      checkMigrationStatus();
    }
  }, [isOpen, user]);

  const checkMigrationStatus = async () => {
    try {
      const status = await getMigrationStatus();
      setMigrationStatus(status);
    } catch (error) {
      console.error('Erro ao verificar status da migração:', error);
    }
  };

  const handleMigrate = async () => {
    if (!user) return;

    setIsMigrating(true);
    setMigrationResult(null);

    try {
      const result = await migrateAll();
      setMigrationResult(result);
      
      if (result.success) {
        // Atualizar status após migração bem-sucedida
        setTimeout(() => {
          checkMigrationStatus();
        }, 1000);
      }
    } catch (error) {
      setMigrationResult({
        success: false,
        errors: ['Erro inesperado durante a migração']
      });
    } finally {
      setIsMigrating(false);
    }
  };

  const hasData = hasDataToMigrate();
  const canMigrate = user && hasData;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Database className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Migração de Dados</h2>
              <p className="text-gray-600">Transfira seus dados para o Supabase</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
            disabled={isMigrating}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!user ? (
            <div className="text-center py-8">
              <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Faça login primeiro
              </h3>
              <p className="text-gray-600 mb-6">
                Você precisa estar autenticado para migrar seus dados.
              </p>
            </div>
          ) : !hasData ? (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Nenhum dado para migrar
              </h3>
              <p className="text-gray-600 mb-6">
                Seus dados já estão no Supabase ou não há dados locais.
              </p>
            </div>
          ) : (
            <>
              {/* Status atual */}
              {migrationStatus && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Status Atual</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Perfil:</span>
                      <span className={`font-medium ${migrationStatus.profileMigrated ? 'text-green-600' : 'text-orange-600'}`}>
                        {migrationStatus.profileMigrated ? 'Migrado' : 'Pendente'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Cursos:</span>
                      <span className={`font-medium ${migrationStatus.coursesMigrated ? 'text-green-600' : 'text-orange-600'}`}>
                        {migrationStatus.coursesMigrated ? 'Migrados' : 'Pendente'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Progresso:</span>
                      <span className={`font-medium ${migrationStatus.progressMigrated ? 'text-green-600' : 'text-orange-600'}`}>
                        {migrationStatus.progressMigrated ? 'Migrado' : 'Pendente'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Bookmarks:</span>
                      <span className={`font-medium ${migrationStatus.bookmarksMigrated ? 'text-green-600' : 'text-orange-600'}`}>
                        {migrationStatus.bookmarksMigrated ? 'Migrados' : 'Pendente'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Informações sobre a migração */}
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">O que será migrado?</h3>
                <ul className="text-blue-800 space-y-1 text-sm">
                  <li>• Seu perfil e configurações</li>
                  <li>• Cursos criados e módulos</li>
                  <li>• Seu progresso de aprendizado</li>
                  <li>• Bookmarks e favoritos</li>
                </ul>
                <p className="text-blue-700 text-sm mt-2">
                  Após a migração, seus dados ficarão sincronizados na nuvem e poderão ser acessados de qualquer dispositivo.
                </p>
              </div>

              {/* Resultado da migração */}
              {migrationResult && (
                <div className={`mb-6 p-4 rounded-lg ${
                  migrationResult.success ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    {migrationResult.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                    <h3 className={`font-semibold ${
                      migrationResult.success ? 'text-green-900' : 'text-red-900'
                    }`}>
                      {migrationResult.success ? 'Migração concluída!' : 'Erro na migração'}
                    </h3>
                  </div>
                  
                  {migrationResult.success ? (
                    <p className="text-green-800 text-sm">
                      Seus dados foram migrados com sucesso para o Supabase.
                    </p>
                  ) : (
                    <div>
                      <p className="text-red-800 text-sm mb-2">
                        Ocorreram erros durante a migração:
                      </p>
                      <ul className="text-red-700 text-sm space-y-1">
                        {migrationResult.errors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Botões de ação */}
              <div className="flex gap-3">
                <button
                  onClick={handleMigrate}
                  disabled={isMigrating || !canMigrate}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isMigrating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Migrando...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-5 h-5" />
                      Iniciar Migração
                    </>
                  )}
                </button>
                
                <button
                  onClick={() => setShowDetails(!showDetails)}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition"
                >
                  {showDetails ? 'Ocultar' : 'Ver'} Detalhes
                </button>
              </div>

              {/* Detalhes técnicos */}
              {showDetails && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Detalhes Técnicos</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>• Dados atuais: localStorage (navegador)</p>
                    <p>• Novo destino: Supabase (nuvem)</p>
                    <p>• Vantagens: Sincronização multi-dispositivo, backup automático</p>
                    <p>• Segurança: Criptografia e autenticação avançada</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            disabled={isMigrating}
            className="px-6 py-2 text-gray-600 hover:text-gray-800 transition disabled:opacity-50"
          >
            {migrationResult?.success ? 'Concluir' : 'Cancelar'}
          </button>
        </div>
      </div>
    </div>
  );
};