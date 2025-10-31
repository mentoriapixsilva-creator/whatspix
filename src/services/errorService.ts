// Serviço Centralizado de Tratamento de Erros
import { supabase } from '../lib/supabase';

// Tipos de erro
export enum ErrorType {
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  NETWORK = 'NETWORK',
  DATABASE = 'DATABASE',
  STORAGE = 'STORAGE',
  UNKNOWN = 'UNKNOWN'
}

// Níveis de severidade
export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

// Interface para erro padronizado
export interface AppError {
  id: string;
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  originalError?: any;
  context?: Record<string, any>;
  timestamp: string;
  userId?: string;
  resolved: boolean;
}

// Classe para gerenciamento de erros
export class ErrorService {
  private static instance: ErrorService;
  private errors: AppError[] = [];
  private maxErrors = 1000; // Limite para evitar vazamento de memória

  private constructor() {}

  // Singleton pattern
  public static getInstance(): ErrorService {
    if (!ErrorService.instance) {
      ErrorService.instance = new ErrorService();
    }
    return ErrorService.instance;
  }

  // Gerar ID único para erro
  private generateErrorId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Determinar tipo de erro baseado no erro original
  private determineErrorType(error: any): ErrorType {
    if (!error) return ErrorType.UNKNOWN;

    const message = error.message?.toLowerCase() || '';
    const status = error.status;

    // Erros de autenticação
    if (message.includes('invalid login') || 
        message.includes('unauthorized') || 
        message.includes('authentication') ||
        status === 401) {
      return ErrorType.AUTHENTICATION;
    }

    // Erros de autorização
    if (message.includes('forbidden') || 
        message.includes('access denied') ||
        message.includes('permission') ||
        status === 403) {
      return ErrorType.AUTHORIZATION;
    }

    // Erros de validação
    if (message.includes('validation') || 
        message.includes('required') ||
        message.includes('invalid') ||
        status === 400) {
      return ErrorType.VALIDATION;
    }

    // Erros de rede
    if (message.includes('network') || 
        message.includes('fetch') ||
        message.includes('connection') ||
        status === 0) {
      return ErrorType.NETWORK;
    }

    // Erros de banco de dados
    if (message.includes('database') || 
        message.includes('constraint') ||
        message.includes('duplicate') ||
        status === 500) {
      return ErrorType.DATABASE;
    }

    // Erros de storage
    if (message.includes('storage') || 
        message.includes('upload') ||
        message.includes('file')) {
      return ErrorType.STORAGE;
    }

    return ErrorType.UNKNOWN;
  }

  // Determinar severidade do erro
  private determineSeverity(error: any): ErrorSeverity {
    const type = this.determineErrorType(error);
    const status = error.status;

    // Erros críticos
    if (type === ErrorType.AUTHENTICATION || 
        type === ErrorType.AUTHORIZATION ||
        status >= 500) {
      return ErrorSeverity.CRITICAL;
    }

    // Erros altos
    if (type === ErrorType.DATABASE || 
        type === ErrorType.STORAGE ||
        status === 429) {
      return ErrorSeverity.HIGH;
    }

    // Erros médios
    if (type === ErrorType.VALIDATION || 
        status >= 400) {
      return ErrorSeverity.MEDIUM;
    }

    // Demais erros são baixos
    return ErrorSeverity.LOW;
  }

  // Criar erro padronizado
  public createError(
    message: string,
    originalError?: any,
    context?: Record<string, any>,
    userId?: string
  ): AppError {
    const error: AppError = {
      id: this.generateErrorId(),
      type: this.determineErrorType(originalError),
      severity: this.determineSeverity(originalError),
      message,
      originalError,
      context,
      timestamp: new Date().toISOString(),
      userId,
      resolved: false
    };

    // Adicionar ao array de erros
    this.addError(error);

    return error;
  }

  // Adicionar erro ao array
  private addError(error: AppError): void {
    this.errors.unshift(error);

    // Manter apenas os erros mais recentes
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }

    // Log no console para debug
    this.logError(error);

    // Enviar para serviço de monitoramento (se configurado)
    this.reportError(error);
  }

  // Log de erro no console
  private logError(error: AppError): void {
    const logMethod = error.severity === ErrorSeverity.CRITICAL ? 'error' :
                     error.severity === ErrorSeverity.HIGH ? 'error' :
                     error.severity === ErrorSeverity.MEDIUM ? 'warn' : 'info';

    console[logMethod](`[${error.type}] ${error.message}`, {
      id: error.id,
      severity: error.severity,
      context: error.context,
      originalError: error.originalError
    });
  }

  // Reportar erro para monitoramento
  private async reportError(error: AppError): Promise<void> {
    // Apenas reportar erros de média severidade para cima
    if (error.severity === ErrorSeverity.LOW) return;

    try {
      // Enviar para tabela de erros no Supabase (se existir)
      const { error: reportError } = await supabase
        .from('error_logs')
        .insert([{
          error_id: error.id,
          type: error.type,
          severity: error.severity,
          message: error.message,
          context: error.context,
          user_id: error.userId,
          created_at: error.timestamp
        }]);

      // Se a tabela não existir, não falhar
      if (reportError && !reportError.message?.includes('relation "error_logs" does not exist')) {
        console.warn('Erro ao reportar erro para o banco:', reportError);
      }
    } catch (e) {
      // Silenciar erros de reportamento para evitar loops infinitos
      console.warn('Falha ao reportar erro:', e);
    }
  }

  // Obter mensagem amigável para o usuário
  public getUserFriendlyMessage(error: AppError): string {
    switch (error.type) {
      case ErrorType.AUTHENTICATION:
        return 'Falha na autenticação. Verifique suas credenciais e tente novamente.';
      
      case ErrorType.AUTHORIZATION:
        return 'Você não tem permissão para realizar esta ação.';
      
      case ErrorType.VALIDATION:
        return 'Dados inválidos. Verifique as informações e tente novamente.';
      
      case ErrorType.NETWORK:
        return 'Problema de conexão. Verifique sua internet e tente novamente.';
      
      case ErrorType.DATABASE:
        return 'Erro no sistema. Tente novamente em alguns instantes.';
      
      case ErrorType.STORAGE:
        return 'Erro ao processar arquivo. Tente novamente.';
      
      default:
        return 'Ocorreu um erro inesperado. Tente novamente.';
    }
  }

  // Obter todos os erros
  public getErrors(): AppError[] {
    return [...this.errors];
  }

  // Obter erros por tipo
  public getErrorsByType(type: ErrorType): AppError[] {
    return this.errors.filter(error => error.type === type);
  }

  // Obter erros por severidade
  public getErrorsBySeverity(severity: ErrorSeverity): AppError[] {
    return this.errors.filter(error => error.severity === severity);
  }

  // Obter erros não resolvidos
  public getUnresolvedErrors(): AppError[] {
    return this.errors.filter(error => !error.resolved);
  }

  // Marcar erro como resolvido
  public resolveError(errorId: string): void {
    const errorIndex = this.errors.findIndex(error => error.id === errorId);
    if (errorIndex !== -1) {
      this.errors[errorIndex].resolved = true;
    }
  }

  // Limpar erros resolvidos
  public clearResolvedErrors(): void {
    this.errors = this.errors.filter(error => !error.resolved);
  }

  // Limpar todos os erros
  public clearAllErrors(): void {
    this.errors = [];
  }

  // Obter estatísticas de erros
  public getErrorStats(): {
    total: number;
    byType: Record<ErrorType, number>;
    bySeverity: Record<ErrorSeverity, number>;
    unresolved: number;
  } {
    const stats = {
      total: this.errors.length,
      byType: {} as Record<ErrorType, number>,
      bySeverity: {} as Record<ErrorSeverity, number>,
      unresolved: this.getUnresolvedErrors().length
    };

    // Contar por tipo
    Object.values(ErrorType).forEach(type => {
      stats.byType[type] = this.getErrorsByType(type).length;
    });

    // Contar por severidade
    Object.values(ErrorSeverity).forEach(severity => {
      stats.bySeverity[severity] = this.getErrorsBySeverity(severity).length;
    });

    return stats;
  }
}

// Instância global do serviço de erros
export const errorService = ErrorService.getInstance();

// Funções de conveniência para tratamento de erros
export const handleError = (
  message: string,
  originalError?: any,
  context?: Record<string, any>
): AppError => {
  return errorService.createError(message, originalError, context);
};

export const handleAsyncError = async (
  asyncFn: () => Promise<any>,
  errorMessage: string,
  context?: Record<string, any>
): Promise<any> => {
  try {
    return await asyncFn();
  } catch (error) {
    const appError = handleError(errorMessage, error, context);
    throw appError;
  }
};

// Hook personalizado para usar o serviço de erros
export const useErrorService = () => {
  return {
    createError: errorService.createError.bind(errorService),
    getUserFriendlyMessage: errorService.getUserFriendlyMessage.bind(errorService),
    getErrors: errorService.getErrors.bind(errorService),
    getErrorsByType: errorService.getErrorsByType.bind(errorService),
    getErrorsBySeverity: errorService.getErrorsBySeverity.bind(errorService),
    getUnresolvedErrors: errorService.getUnresolvedErrors.bind(errorService),
    resolveError: errorService.resolveError.bind(errorService),
    clearResolvedErrors: errorService.clearResolvedErrors.bind(errorService),
    clearAllErrors: errorService.clearAllErrors.bind(errorService),
    getErrorStats: errorService.getErrorStats.bind(errorService)
  };
};

// Exportar tipos e serviço
export default errorService;