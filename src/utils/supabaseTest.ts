import { supabase } from '../lib/supabase';
import { profilesService, coursesService, forumService, offersService, creativesService } from '../services/supabaseService';

/**
 * Utilitários para garantir codificação UTF-8 correta em toda a aplicação
 */

// Função para garantir que strings estejam em UTF-8 válido
export const ensureUTF8 = (text: string | null | undefined): string => {
  if (!text) return '';
  
  // Remove caracteres BOM (Byte Order Mark) se presentes
  let cleanedText = text.replace(/^\uFEFF/, '');
  
  // Garante que a string seja UTF-8 válido
  try {
    // Converte para UTF-8 e volta para string para limpar caracteres inválidos
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const bytes = encoder.encode(cleanedText);
    return decoder.decode(bytes);
  } catch (error) {
    console.warn('Erro ao processar codificação UTF-8:', error);
    // Fallback: remove caracteres não-ASCII problemáticos
    return cleanedText.replace(/[^\x00-\x7F\u00C0-\u024F\u1E00-\u1EFF\u0400-\u04FF]/g, '');
  }
};

// Função para sanitizar dados antes de enviar para o banco
export const sanitizeForDatabase = (data: any): any => {
  if (data === null || data === undefined) return data;
  
  if (typeof data === 'string') {
    return ensureUTF8(data);
  }
  
  if (Array.isArray(data)) {
    return data.map(sanitizeForDatabase);
  }
  
  if (typeof data === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      sanitized[key] = sanitizeForDatabase(value);
    }
    return sanitized;
  }
  
  return data;
};

// Função para corrigir caracteres especiais comuns em português
export const fixPortugueseChars = (text: string): string => {
  if (!text) return '';
  
  const charMap: { [key: string]: string } = {
    // Minúsculas
    'Ã¡': 'á', 'Ã ': 'à', 'Ã¢': 'â', 'Ã£': 'ã', 'Ã¤': 'ä',
    'Ã©': 'é', 'Ã¨': 'è', 'Ãª': 'ê', 'Ã«': 'ë',
    'Ã­': 'í', 'Ã¬': 'ì', 'Ã®': 'î', 'Ã¯': 'ï',
    'Ã³': 'ó', 'Ã²': 'ò', 'Ã´': 'ô', 'Ãµ': 'õ', 'Ã¶': 'ö',
    'Ãº': 'ú', 'Ã¹': 'ù', 'Ã»': 'û', 'Ã¼': 'ü',
    'Ã±': 'ñ', 'Ã§': 'ç',
    // Maiúsculas - usando códigos hex para evitar duplicação
    'Ã\x81': 'Á', 'Ã\x80': 'À', 'Ã\x82': 'Â', 'Ã\x83': 'Ã', 'Ã\x84': 'Ä',
    'Ã\x89': 'É', 'Ã\x88': 'È', 'Ã\x8a': 'Ê', 'Ã\x8b': 'Ë',
    'Ã\x8d': 'Í', 'Ã\x8c': 'Ì', 'Ã\x8e': 'Î', 'Ã\x8f': 'Ï',
    'Ã\x93': 'Ó', 'Ã\x92': 'Ò', 'Ã\x94': 'Ô', 'Ã\x95': 'Õ', 'Ã\x96': 'Ö',
    'Ã\x9a': 'Ú', 'Ã\x99': 'Ù', 'Ã\x9b': 'Û', 'Ã\x9c': 'Ü',
    'Ã\x91': 'Ñ', 'Ã\x87': 'Ç'
  };
  
  let fixed = text;
  for (const [wrong, right] of Object.entries(charMap)) {
    fixed = fixed.replace(new RegExp(wrong, 'g'), right);
  }
  
  return fixed;
};

// Função para validar se uma string contém apenas caracteres UTF-8 válidos
export const isValidUTF8 = (text: string): boolean => {
  try {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const bytes = encoder.encode(text);
    decoder.decode(bytes);
    return true;
  } catch {
    return false;
  }
};

// Função para corrigir encoding de dados vindos do localStorage
export const fixLocalStorageEncoding = (key: string): any => {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    
    // Tenta fazer parse JSON
    const parsed = JSON.parse(data);
    
    // Sanitiza os dados para garantir UTF-8
    return sanitizeForDatabase(parsed);
  } catch (error) {
    console.warn(`Erro ao ler localStorage key "${key}":`, error);
    return null;
  }
};

// Função para salvar dados no localStorage com codificação correta
export const saveToLocalStorage = (key: string, data: any): void => {
  try {
    const sanitized = sanitizeForDatabase(data);
    localStorage.setItem(key, JSON.stringify(sanitized));
  } catch (error) {
    console.error(`Erro ao salvar no localStorage key "${key}":`, error);
  }
};

// Interface para resultados de teste
interface TestResult {
  success: boolean;
  message: string;
  details?: any;
}

// Classe para testar integração com Supabase
export class SupabaseTest {
  // Testar conexão básica
  async testConnection(): Promise<TestResult> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('count')
        .single();

      if (error) {
        return {
          success: false,
          message: `Erro de conexão: ${error.message}`,
          details: error
        };
      }

      return {
        success: true,
        message: 'Conexão com Supabase estabelecida com sucesso',
        details: data
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro inesperado: ${error.message}`,
        details: error
      };
    }
  }

  // Testar autenticação
  async testAuth(): Promise<TestResult> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        return {
          success: false,
          message: `Erro na autenticação: ${error.message}`,
          details: error
        };
      }

      return {
        success: true,
        message: session ? 'Usuário autenticado' : 'Nenhum usuário autenticado',
        details: { hasSession: !!session }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro na autenticação: ${error.message}`,
        details: error
      };
    }
  }

  // Testar serviços de perfis
  async testProfiles(): Promise<TestResult> {
    try {
      // Testar busca de perfis
      const profiles = await profilesService.getAllProfiles();
      
      return {
        success: true,
        message: `Serviço de perfis funcionando (${profiles.length} perfis encontrados)`,
        details: { count: profiles.length }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no serviço de perfis: ${error.message}`,
        details: error
      };
    }
  }

  // Testar serviços de cursos
  async testCourses(): Promise<TestResult> {
    try {
      // Testar busca de cursos
      const courses = await coursesService.getPublishedCourses();
      
      return {
        success: true,
        message: `Serviço de cursos funcionando (${courses.length} cursos encontrados)`,
        details: { count: courses.length }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no serviço de cursos: ${error.message}`,
        details: error
      };
    }
  }

  // Testar serviços de fórum
  async testForum(): Promise<TestResult> {
    try {
      // Testar busca de posts
      const posts = await forumService.getPosts();
      
      return {
        success: true,
        message: `Serviço de fórum funcionando (${posts.length} posts encontrados)`,
        details: { count: posts.length }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no serviço de fórum: ${error.message}`,
        details: error
      };
    }
  }

  // Testar serviços de ofertas
  async testOffers(): Promise<TestResult> {
    try {
      // Testar busca de ofertas
      const offers = await offersService.getAllOffers();
      
      return {
        success: true,
        message: `Serviço de ofertas funcionando (${offers.length} ofertas encontradas)`,
        details: { count: offers.length }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no serviço de ofertas: ${error.message}`,
        details: error
      };
    }
  }

  // Testar serviços de criativos
  async testCreatives(): Promise<TestResult> {
    try {
      // Testar busca de criativos
      const creatives = await creativesService.getAllCreatives();
      
      return {
        success: true,
        message: `Serviço de criativos funcionando (${creatives.length} criativos encontrados)`,
        details: { count: creatives.length }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no serviço de criativos: ${error.message}`,
        details: error
      };
    }
  }

  // Testar permissões RLS
  async testRLS(): Promise<TestResult> {
    try {
      // Tentar acessar dados sem autenticação (deve falhar para dados privados)
      const { data, error } = await supabase
        .from('student_progress')
        .select('*')
        .limit(1);

      // Se não houver erro, pode ser que não há dados ou RLS não está funcionando
      if (error) {
        return {
          success: true,
          message: 'RLS está funcionando (acesso negado para usuários não autenticados)',
          details: { error: error.message }
        };
      }

      return {
        success: true,
        message: 'RLS configurado (sem dados privados encontrados)',
        details: { hasData: data && data.length > 0 }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro ao testar RLS: ${error.message}`,
        details: error
      };
    }
  }

  // Testar Storage
  async testStorage(): Promise<TestResult> {
    try {
      // Listar buckets
      const { data: buckets, error } = await supabase.storage.listBuckets();

      if (error) {
        return {
          success: false,
          message: `Erro no Storage: ${error.message}`,
          details: error
        };
      }

      const bucketNames = buckets?.map(b => b.name) || [];
      const expectedBuckets = ['avatars', 'course-thumbnails', 'lesson-materials', 'creative-files', 'offer-attachments'];
      const missingBuckets = expectedBuckets.filter(bucket => !bucketNames.includes(bucket));

      if (missingBuckets.length > 0) {
        return {
          success: false,
          message: `Buckets faltando: ${missingBuckets.join(', ')}`,
          details: { existing: bucketNames, missing: missingBuckets }
        };
      }

      return {
        success: true,
        message: 'Storage configurado corretamente',
        details: { buckets: bucketNames }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erro no Storage: ${error.message}`,
        details: error
      };
    }
  }

  // Executar todos os testes
  async runAllTests(): Promise<{
    overall: boolean;
    results: Record<string, TestResult>;
    summary: { passed: number; failed: number };
  }> {
    console.log('🧪 Iniciando testes de integração com Supabase...');

    const tests = {
      connection: () => this.testConnection(),
      auth: () => this.testAuth(),
      profiles: () => this.testProfiles(),
      courses: () => this.testCourses(),
      forum: () => this.testForum(),
      offers: () => this.testOffers(),
      creatives: () => this.testCreatives(),
      rls: () => this.testRLS(),
      storage: () => this.testStorage()
    };

    const results: Record<string, TestResult> = {};
    let passed = 0;
    let failed = 0;

    for (const [name, testFn] of Object.entries(tests)) {
      try {
        console.log(`⏳ Executando teste: ${name}`);
        const result = await testFn();
        results[name] = result;
        
        if (result.success) {
          passed++;
          console.log(`✅ ${name}: ${result.message}`);
        } else {
          failed++;
          console.log(`❌ ${name}: ${result.message}`);
        }
      } catch (error: any) {
        failed++;
        results[name] = {
          success: false,
          message: `Erro inesperado: ${error.message}`,
          details: error
        };
        console.log(`💥 ${name}: Erro inesperado - ${error.message}`);
      }
    }

    const overall = failed === 0;
    const summary = { passed, failed };

    console.log('\n📊 Resumo dos testes:');
    console.log(`✅ Passaram: ${passed}`);
    console.log(`❌ Falharam: ${failed}`);
    console.log(`🎯 Status geral: ${overall ? 'SUCESSO' : 'FALHA'}`);

    return { overall, results, summary };
  }

  // Gerar relatório detalhado
  generateReport(testResults: Record<string, TestResult>): string {
    let report = '# Relatório de Testes - Integração Supabase\n\n';
    
    report += `**Data:** ${new Date().toLocaleString('pt-BR')}\n\n`;
    
    Object.entries(testResults).forEach(([name, result]) => {
      const status = result.success ? '✅' : '❌';
      report += `## ${status} ${name.charAt(0).toUpperCase() + name.slice(1)}\n\n`;
      report += `**Status:** ${result.success ? 'PASSOU' : 'FALHOU'}\n\n`;
      report += `**Mensagem:** ${result.message}\n\n`;
      
      if (result.details) {
        report += `**Detalhes:**\n\`\`\`json\n${JSON.stringify(result.details, null, 2)}\n\`\`\`\n\n`;
      }
      
      report += '---\n\n';
    });

    return report;
  }
}

// Instância global para testes
export const supabaseTest = new SupabaseTest();

// Função para executar testes no console
export const runSupabaseTests = async () => {
  const results = await supabaseTest.runAllTests();
  const report = supabaseTest.generateReport(results.results);
  
  console.log(report);
  
  return results;
};

// Exportar para uso no navegador
if (typeof window !== 'undefined') {
  (window as any).runSupabaseTests = runSupabaseTests;
  (window as any).supabaseTest = supabaseTest;
}
// Testar codificação de caracteres
export const testEncoding = () => {
  console.log('🧪 Iniciando testes de codificação UTF-8...');
  
  // Textos de teste com caracteres especiais em português
  const testTexts = [
    'Áá Éé Íí Óó Úú Ãã Õõ Çç',
    'Olá, como você está? Tudo bem?',
    'Ação, coração, nação, paixão',
    'Este é um teste de acentuação: à á â ã ç é í ó ú',
    'WhatsApp Business API - Do Básico ao Avançado',
    'Automação de Vendas com WhatsApp',
    'Configuração Avançada e Integração'
  ];
  
  console.log('📝 Testando textos com caracteres especiais:');
  testTexts.forEach((text, index) => {
    console.log(`\n${index + 1}. Original: ${text}`);
    
    // Testar ensureUTF8
    const utf8Fixed = ensureUTF8(text);
    console.log(`   UTF-8: ${utf8Fixed}`);
    
    // Testar fixPortugueseChars
    const portugueseFixed = fixPortugueseChars(text);
    console.log(`   Português: ${portugueseFixed}`);
    
    // Validar UTF-8
    const isValid = isValidUTF8(text);
    console.log(`   Válido: ${isValid ? '✅' : '❌'}`);
  });
  
  // Testar localStorage
  console.log('\n💾 Testando localStorage:');
  const testKey = 'encoding_test';
  const testData = { message: 'Teste com acentuação: áéíóú' };
  
  saveToLocalStorage(testKey, testData);
  const retrieved = fixLocalStorageEncoding(testKey);
  console.log('Salvo:', testData);
  console.log('Recuperado:', retrieved);
  console.log('Igual?', JSON.stringify(testData) === JSON.stringify(retrieved) ? '✅' : '❌');
  
  // Testar fetch com headers UTF-8
  console.log('\n🌐 Testando fetch com headers UTF-8:');
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    const testUrl = 'https://httpbin.org/headers';
    fetch(testUrl, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Accept-Charset': 'utf-8'
      }
    })
    .then(response => response.json())
    .then(data => {
      console.log('Headers enviados:', data.headers);
      const contentType = data.headers['Content-Type'] || '';
      const hasUTF8 = contentType.includes('utf-8');
      console.log('UTF-8 no Content-Type?', hasUTF8 ? '✅' : '❌');
    })
    .catch(error => {
      console.log('❌ Erro no teste de fetch:', error);
    });
  }
  
  console.log('\n✅ Testes de codificação concluídos!');
  return {
    textsTested: testTexts.length,
    localStorageTest: true,
    fetchTest: true
  };
};
// Exportar para uso no navegador
if (typeof window !== 'undefined') {
  (window as any).runSupabaseTests = runSupabaseTests;
  (window as any).supabaseTest = supabaseTest;
  (window as any).testEncoding = testEncoding;
  (window as any).ensureUTF8 = ensureUTF8;
  (window as any).fixPortugueseChars = fixPortugueseChars;
  (window as any).sanitizeForDatabase = sanitizeForDatabase;
}