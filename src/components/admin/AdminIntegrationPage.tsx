import { useState, useEffect } from 'react';
import { supabaseTest } from '../../utils/supabaseTest';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Database,
  Shield,
  HardDrive,
  Users,
  BookOpen,
  MessageSquare,
  ShoppingBag,
  Palette,
  Play,
  FileText
} from 'lucide-react';

interface TestResult {
  success: boolean;
  message: string;
  details?: any;
}

interface TestStatus {
  name: string;
  icon: React.ReactNode;
  status: 'pending' | 'running' | 'success' | 'error';
  result?: TestResult;
}

export const AdminIntegrationPage = () => {
  const [testStatuses, setTestStatuses] = useState<TestStatus[]>([
    { name: 'connection', icon: <Database className="w-5 h-5" />, status: 'pending' },
    { name: 'auth', icon: <Shield className="w-5 h-5" />, status: 'pending' },
    { name: 'profiles', icon: <Users className="w-5 h-5" />, status: 'pending' },
    { name: 'courses', icon: <BookOpen className="w-5 h-5" />, status: 'pending' },
    { name: 'forum', icon: <MessageSquare className="w-5 h-5" />, status: 'pending' },
    { name: 'offers', icon: <ShoppingBag className="w-5 h-5" />, status: 'pending' },
    { name: 'creatives', icon: <Palette className="w-5 h-5" />, status: 'pending' },
    { name: 'storage', icon: <HardDrive className="w-5 h-5" />, status: 'pending' },
    { name: 'rls', icon: <Shield className="w-5 h-5" />, status: 'pending' }
  ]);
  
  const [isRunning, setIsRunning] = useState(false);
  const [overallResult, setOverallResult] = useState<{ success: boolean; passed: number; failed: number } | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const runTests = async () => {
    setIsRunning(true);
    setOverallResult(null);
    
    // Resetar status
    setTestStatuses(prev => prev.map(test => ({ ...test, status: 'pending', result: undefined })));

    const testMethods = {
      connection: () => supabaseTest.testConnection(),
      auth: () => supabaseTest.testAuth(),
      profiles: () => supabaseTest.testProfiles(),
      courses: () => supabaseTest.testCourses(),
      forum: () => supabaseTest.testForum(),
      offers: () => supabaseTest.testOffers(),
      creatives: () => supabaseTest.testCreatives(),
      storage: () => supabaseTest.testStorage(),
      rls: () => supabaseTest.testRLS()
    };

    const results: Record<string, TestResult> = {};
    let passed = 0;
    let failed = 0;

    // Executar testes sequencialmente
    for (const [name, testFn] of Object.entries(testMethods)) {
      // Atualizar status para "running"
      setTestStatuses(prev => 
        prev.map(test => 
          test.name === name 
            ? { ...test, status: 'running' as const }
            : test
        )
      );

      try {
        const result = await testFn();
        results[name] = result;
        
        // Atualizar status final
        setTestStatuses(prev => 
          prev.map(test => 
            test.name === name 
              ? { 
                  ...test, 
                  status: result.success ? 'success' as const : 'error' as const,
                  result 
                }
              : test
          )
        );

        if (result.success) {
          passed++;
        } else {
          failed++;
        }

        // Pequeno delay entre testes para visualização
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error: any) {
        const errorResult: TestResult = {
          success: false,
          message: `Erro inesperado: ${error.message}`,
          details: error
        };
        
        results[name] = errorResult;
        failed++;
        
        setTestStatuses(prev => 
          prev.map(test => 
            test.name === name 
              ? { ...test, status: 'error' as const, result: errorResult }
              : test
          )
        );
      }
    }

    const overallSuccess = failed === 0;
    setOverallResult({ success: overallSuccess, passed, failed });
    setIsRunning(false);
  };

  const getStatusIcon = (status: TestStatus['status']) => {
    switch (status) {
      case 'running':
        return <Loader2 className="w-5 h-5 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: TestStatus['status']) => {
    switch (status) {
      case 'running':
        return 'border-blue-200 bg-blue-50';
      case 'success':
        return 'border-green-200 bg-green-50';
      case 'error':
        return 'border-red-200 bg-red-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const getTestName = (name: string) => {
    const names: Record<string, string> = {
      connection: 'Conexão',
      auth: 'Autenticação',
      profiles: 'Perfis',
      courses: 'Cursos',
      forum: 'Fórum',
      offers: 'Ofertas',
      creatives: 'Criativos',
      storage: 'Storage',
      rls: 'Segurança (RLS)'
    };
    return names[name] || name;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Teste de Integração</h1>
        <p className="text-gray-600">
          Verifique se todos os serviços do Supabase estão funcionando corretamente.
        </p>
      </div>

      {/* Botão de execução */}
      <div className="mb-8">
        <button
          onClick={runTests}
          disabled={isRunning}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Executando Testes...
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Executar Todos os Testes
            </>
          )}
        </button>
      </div>

      {/* Resultado geral */}
      {overallResult && (
        <div className={`mb-8 p-6 rounded-lg border-2 ${
          overallResult.success 
            ? 'border-green-200 bg-green-50' 
            : 'border-red-200 bg-red-50'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            {overallResult.success ? (
              <CheckCircle className="w-8 h-8 text-green-600" />
            ) : (
              <XCircle className="w-8 h-8 text-red-600" />
            )}
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {overallResult.success ? 'Todos os Testes Passaram' : 'Alguns Testes Falharam'}
              </h2>
              <p className="text-gray-600">
                {overallResult.passed} passaram, {overallResult.failed} falharam
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Grade de testes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {testStatuses.map((test) => (
          <div
            key={test.name}
            className={`p-4 rounded-lg border-2 transition-all ${getStatusColor(test.status)}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {test.icon}
                <h3 className="font-semibold text-gray-900">
                  {getTestName(test.name)}
                </h3>
              </div>
              {getStatusIcon(test.status)}
            </div>
            
            {test.result && (
              <div className="text-sm">
                <p className={`font-medium ${
                  test.result.success ? 'text-green-700' : 'text-red-700'
                }`}>
                  {test.result.message}
                </p>
                
                {showDetails && test.result.details && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-blue-600 hover:text-blue-800">
                      Ver detalhes
                    </summary>
                    <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                      {JSON.stringify(test.result.details, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Controles adicionais */}
      <div className="flex gap-4">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
        >
          {showDetails ? 'Ocultar' : 'Mostrar'} Detalhes
        </button>
        
        <button
          onClick={() => {
            import('../../utils/supabaseTest').then(({ runSupabaseTests }) => {
              runSupabaseTests();
            });
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
        >
          Executar no Console
        </button>
        
        <button
          onClick={() => {
            const report = supabaseTest.generateReport(
              Object.fromEntries(
                testStatuses
                  .filter(t => t.result)
                  .map(t => [t.name, t.result!])
              )
            );
            
            const blob = new Blob([report], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `supabase-test-report-${new Date().toISOString().split('T')[0]}.md`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          Baixar Relatório
        </button>
      </div>

      {/* Informações adicionais */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">Informações Úteis</h3>
        <ul className="text-blue-800 space-y-1 text-sm">
          <li>• Execute os testes após configurar o Supabase</li>
          <li>• Verifique se todos os buckets do Storage foram criados</li>
          <li>• Confirme se as políticas RLS estão ativas</li>
          <li>• Use o console do navegador para debug detalhado</li>
          <li>• Baixe o relatório para documentação</li>
        </ul>
      </div>
    </div>
  );
};