// Serviço de Cache Centralizado para Performance
import { supabase } from '../lib/supabase';

// Tipos de cache
export enum CacheType {
  MEMORY = 'MEMORY',
  LOCAL_STORAGE = 'LOCAL_STORAGE',
  SESSION_STORAGE = 'SESSION_STORAGE',
  SUPABASE = 'SUPABASE'
}

// Interface para item de cache
export interface CacheItem<T = any> {
  key: string;
  value: T;
  type: CacheType;
  expiresAt?: number;
  createdAt: number;
  accessCount: number;
  lastAccessed: number;
}

// Interface para opções de cache
export interface CacheOptions {
  ttl?: number; // Time to live em segundos
  type?: CacheType;
  persist?: boolean; // Se deve persistir entre sessões
}

// Classe para gerenciamento de cache
class CacheService {
  private static instance: CacheService;
  private memoryCache: Map<string, CacheItem> = new Map();
  private maxMemoryItems = 100; // Limite de itens em memória
  private defaultTTL = 300; // 5 minutos padrão
  private prefix = 'whatspix_cache_';

  private constructor() {
    // Limpar cache expirado ao iniciar
    this.cleanExpiredCache();
    
    // Configurar limpeza periódica
    setInterval(() => this.cleanExpiredCache(), 60000); // A cada minuto
  }

  // Singleton pattern
  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  // Gerar chave de cache com prefixo
  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  // Obter timestamp de expiração
  private getExpirationTime(ttl?: number): number {
    const timeToLive = ttl || this.defaultTTL;
    return Date.now() + (timeToLive * 1000);
  }

  // Verificar se item expirou
  private isExpired(item: CacheItem): boolean {
    if (!item.expiresAt) return false;
    return Date.now() > item.expiresAt;
  }

  // Limpar cache expirado
  private cleanExpiredCache(): void {
    // Limpar cache de memória
    for (const [key, item] of this.memoryCache.entries()) {
      if (this.isExpired(item)) {
        this.memoryCache.delete(key);
      }
    }

    // Limpar localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          const item = JSON.parse(localStorage.getItem(key) || '{}');
          if (this.isExpired(item)) {
            localStorage.removeItem(key);
          }
        }
      }
    } catch (error) {
      console.warn('Erro ao limpar cache do localStorage:', error);
    }

    // Limpar sessionStorage
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          const item = JSON.parse(sessionStorage.getItem(key) || '{}');
          if (this.isExpired(item)) {
            sessionStorage.removeItem(key);
          }
        }
      }
    } catch (error) {
      console.warn('Erro ao limpar cache do sessionStorage:', error);
    }
  }

  // Salvar item no cache
  public set<T>(
    key: string,
    value: T,
    options: CacheOptions = {}
  ): void {
    const cacheKey = this.getKey(key);
    const type = options.type || CacheType.MEMORY;
    const expiresAt = options.ttl ? this.getExpirationTime(options.ttl) : undefined;

    const item: CacheItem<T> = {
      key: cacheKey,
      value,
      type,
      expiresAt,
      createdAt: Date.now(),
      accessCount: 0,
      lastAccessed: Date.now()
    };

    try {
      switch (type) {
        case CacheType.MEMORY:
          // Limitar itens em memória
          if (this.memoryCache.size >= this.maxMemoryItems) {
            // Remover item menos acessado (LRU)
            let oldestKey = '';
            let oldestAccess = Date.now();
            
            for (const [k, v] of this.memoryCache.entries()) {
              if (v.lastAccessed < oldestAccess) {
                oldestAccess = v.lastAccessed;
                oldestKey = k;
              }
            }
            
            if (oldestKey) {
              this.memoryCache.delete(oldestKey);
            }
          }
          
          this.memoryCache.set(cacheKey, item);
          break;

        case CacheType.LOCAL_STORAGE:
          localStorage.setItem(cacheKey, JSON.stringify(item));
          break;

        case CacheType.SESSION_STORAGE:
          sessionStorage.setItem(cacheKey, JSON.stringify(item));
          break;

        case CacheType.SUPABASE:
          // Implementar cache no Supabase (tabela de cache)
          this.saveToSupabaseCache(item);
          break;
      }
    } catch (error) {
      console.error(`Erro ao salvar cache ${key}:`, error);
    }
  }

  // Obter item do cache
  public async get<T>(key: string, defaultValue?: T): Promise<T | undefined> {
    const cacheKey = this.getKey(key);

    try {
      // Tentar obter do cache de memória primeiro
      let item = this.memoryCache.get(cacheKey);
      
      if (!item) {
        // Tentar localStorage
        const localStorageItem = localStorage.getItem(cacheKey);
        if (localStorageItem) {
          item = JSON.parse(localStorageItem);
        }
      }

      if (!item) {
        // Tentar sessionStorage
        const sessionStorageItem = sessionStorage.getItem(cacheKey);
        if (sessionStorageItem) {
          item = JSON.parse(sessionStorageItem);
        }
      }

      if (!item) {
        // Tentar Supabase cache
        item = await this.getFromSupabaseCache(cacheKey);
      }

      if (item) {
        // Verificar se expirou
        if (this.isExpired(item)) {
          this.delete(key);
          return defaultValue;
        }

        // Atualizar estatísticas de acesso
        item.accessCount++;
        item.lastAccessed = Date.now();

        // Se for de memória, atualizar o item
        if (item.type === CacheType.MEMORY) {
          this.memoryCache.set(cacheKey, item);
        }

        return item.value;
      }

      return defaultValue;
    } catch (error) {
      console.error(`Erro ao obter cache ${key}:`, error);
      return defaultValue;
    }
  }

  // Verificar se item existe no cache
  public has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  // Remover item do cache
  public delete(key: string): void {
    const cacheKey = this.getKey(key);

    try {
      // Remover de todos os tipos de cache
      this.memoryCache.delete(cacheKey);
      localStorage.removeItem(cacheKey);
      sessionStorage.removeItem(cacheKey);
      
      // Remover do Supabase cache
      this.deleteFromSupabaseCache(cacheKey);
    } catch (error) {
      console.error(`Erro ao remover cache ${key}:`, error);
    }
  }

  // Limpar todo o cache
  public clear(): void {
    try {
      // Limpar cache de memória
      this.memoryCache.clear();

      // Limpar localStorage
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));

      // Limpar sessionStorage
      const sessionKeysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          sessionKeysToRemove.push(key);
        }
      }
      sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));

      // Limpar Supabase cache
      this.clearSupabaseCache();
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
    }
  }

  // Salvar no Supabase cache
  private async saveToSupabaseCache(item: CacheItem): Promise<void> {
    try {
      const { error } = await supabase
        .from('cache')
        .upsert({
          key: item.key,
          value: JSON.stringify(item),
          expires_at: item.expiresAt ? new Date(item.expiresAt).toISOString() : null
        });

      if (error) {
        console.warn('Erro ao salvar cache no Supabase:', error);
      }
    } catch (error) {
      console.warn('Erro ao salvar cache no Supabase:', error);
    }
  }

  // Obter do Supabase cache
  private async getFromSupabaseCache(key: string): Promise<CacheItem | null> {
    try {
      const { data, error } = await supabase
        .from('cache')
        .select('*')
        .eq('key', key)
        .single();

      if (error || !data) {
        return null;
      }

      return JSON.parse(data.value);
    } catch (error) {
      console.warn('Erro ao obter cache do Supabase:', error);
      return null;
    }
  }

  // Remover do Supabase cache
  private async deleteFromSupabaseCache(key: string): Promise<void> {
    try {
      await supabase
        .from('cache')
        .delete()
        .eq('key', key);
    } catch (error) {
      console.warn('Erro ao remover cache do Supabase:', error);
    }
  }

  // Limpar Supabase cache
  private async clearSupabaseCache(): Promise<void> {
    try {
      await supabase
        .from('cache')
        .delete()
        .like('key', `${this.prefix}%`);
    } catch (error) {
      console.warn('Erro ao limpar cache do Supabase:', error);
    }
  }

  // Obter estatísticas do cache
  public getStats(): {
    totalItems: number;
    memoryItems: number;
    localStorageItems: number;
    sessionStorageItems: number;
    hitRate: number;
    mostAccessed: CacheItem[];
  } {
    let localStorageItems = 0;
    let sessionStorageItems = 0;
    let totalAccess = 0;
    const itemsByAccess: CacheItem[] = [];

    // Contar itens em localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        localStorageItems++;
        
        try {
          const item = JSON.parse(localStorage.getItem(key) || '{}');
          totalAccess += item.accessCount;
          itemsByAccess.push(item);
        } catch (e) {
          // Ignorar erros
        }
      }
    }

    // Contar itens em sessionStorage
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        sessionStorageItems++;
        
        try {
          const item = JSON.parse(sessionStorage.getItem(key) || '{}');
          totalAccess += item.accessCount;
          itemsByAccess.push(item);
        } catch (e) {
          // Ignorar erros
        }
      }
    }

    // Adicionar itens de memória
    for (const item of this.memoryCache.values()) {
      totalAccess += item.accessCount;
      itemsByAccess.push(item);
    }

    // Ordenar por mais acessados
    const mostAccessed = itemsByAccess
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, 10);

    return {
      totalItems: this.memoryCache.size + localStorageItems + sessionStorageItems,
      memoryItems: this.memoryCache.size,
      localStorageItems,
      sessionStorageItems,
      hitRate: totalAccess > 0 ? (totalAccess / (this.memoryCache.size + localStorageItems + sessionStorageItems)) : 0,
      mostAccessed
    };
  }

  // Pré-carregar dados comuns
  public async preloadCommonData(): Promise<void> {
    try {
      // Pré-carregar cursos publicados
      const courses = await supabase
        .from('courses')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(20);

      if (courses.data) {
        this.set('published_courses', courses.data, {
          ttl: 600, // 10 minutos
          type: CacheType.MEMORY
        });
      }

      // Pré-carregar posts populares do fórum
      const popularPosts = await supabase
        .from('forum_posts')
        .select('*, profiles(*)')
        .order('likes', { ascending: false })
        .order('views', { ascending: false })
        .limit(10);

      if (popularPosts.data) {
        this.set('popular_forum_posts', popularPosts.data, {
          ttl: 300, // 5 minutos
          type: CacheType.MEMORY
        });
      }
    } catch (error) {
      console.warn('Erro ao pré-carregar dados:', error);
    }
  }
}

// Instância global do serviço de cache
export const cacheService = CacheService.getInstance();

// Funções de conveniência para cache
export const setCache = <T>(
  key: string,
  value: T,
  options?: CacheOptions
): void => {
  cacheService.set(key, value, options);
};

export const getCache = <T>(
  key: string,
  defaultValue?: T
): Promise<T | undefined> => {
  return cacheService.get<T>(key, defaultValue);
};

export const hasCache = (key: string): boolean => {
  return cacheService.has(key);
};

export const deleteCache = (key: string): void => {
  cacheService.delete(key);
};

export const clearCache = (): void => {
  cacheService.clear();
};

// Hook personalizado para usar o cache
export const useCache = () => {
  return {
    set: cacheService.set.bind(cacheService),
    get: cacheService.get.bind(cacheService),
    has: cacheService.has.bind(cacheService),
    delete: cacheService.delete.bind(cacheService),
    clear: cacheService.clear.bind(cacheService),
    getStats: cacheService.getStats.bind(cacheService),
    preloadCommonData: cacheService.preloadCommonData.bind(cacheService)
  };
};

// Exportar serviço
export default cacheService;