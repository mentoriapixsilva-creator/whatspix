import { supabase } from '../lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

// Tipos de eventos que podemos escutar
export type RealtimeEvent =
  | 'forum_post_created'
  | 'forum_post_updated'
  | 'forum_comment_created'
  | 'forum_like_added'
  | 'forum_like_removed'
  | 'offer_created'
  | 'offer_updated'
  | 'creative_created'
  | 'creative_updated'
  | 'notification_created'
  | 'course_updated'
  | 'lesson_completed'
  | 'badge_earned';

// Interface para callbacks de eventos
export interface RealtimeCallback {
  (payload: any): void;
}

// Interface para payload de eventos do banco de dados
interface DatabasePayload {
  schema: string;
  table: string;
  commit_timestamp: string;
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new?: any;
  old?: any;
}

// Classe para gerenciar inscrições Realtime
export class RealtimeService {
  private channels: Map<string, RealtimeChannel> = new Map();
  private subscriptions: Map<RealtimeEvent, Set<RealtimeCallback>> = new Map();

  // Inscrever-se a eventos de uma tabela específica
  subscribeToTable(
    tableName: string,
    events: ('INSERT' | 'UPDATE' | 'DELETE')[],
    callback: RealtimeCallback,
    filter?: string
  ): string {
    const channelName = `${tableName}_${Date.now()}`;
    
    let channel = supabase.channel(channelName);
    
    // Configurar eventos
    events.forEach(event => {
      const config: any = {
        event,
        schema: 'public',
        table: tableName
      };
      
      // Adicionar filtro se fornecido
      if (filter) {
        config.filter = filter;
      }
      
      channel = channel.on('postgres_changes', config, (payload: DatabasePayload) => {
        this.handleTableEvent(tableName, event, payload);
        callback(payload);
      });
    });
    
    // Inscrever canal
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`Inscrito no canal ${channelName} para tabela ${tableName}`);
      } else if (status === 'CHANNEL_ERROR') {
        console.error(`Erro no canal ${channelName}`);
      }
    });
    
    this.channels.set(channelName, channel);
    return channelName;
  }

  // Inscrever-se a eventos específicos do sistema
  subscribeToEvent(event: RealtimeEvent, callback: RealtimeCallback): void {
    if (!this.subscriptions.has(event)) {
      this.subscriptions.set(event, new Set());
    }
    this.subscriptions.get(event)!.add(callback);
  }

  // Desinscrever de um canal específico
  unsubscribe(channelName: string): void {
    const channel = this.channels.get(channelName);
    if (channel) {
      supabase.removeChannel(channel);
      this.channels.delete(channelName);
    }
  }

  // Desinscrever de todos os canais
  unsubscribeAll(): void {
    this.channels.forEach((channel) => {
      supabase.removeChannel(channel);
    });
    this.channels.clear();
    this.subscriptions.clear();
  }

  // Manipular eventos de tabela e converter para eventos do sistema
  private handleTableEvent(
    tableName: string,
    event: 'INSERT' | 'UPDATE' | 'DELETE',
    payload: DatabasePayload
  ): void {
    let systemEvent: RealtimeEvent | null = null;

    switch (tableName) {
      case 'forum_posts':
        if (event === 'INSERT') systemEvent = 'forum_post_created';
        else if (event === 'UPDATE') systemEvent = 'forum_post_updated';
        break;
        
      case 'forum_comments':
        if (event === 'INSERT') systemEvent = 'forum_comment_created';
        break;
        
      case 'forum_likes':
        if (event === 'INSERT') systemEvent = 'forum_like_added';
        else if (event === 'DELETE') systemEvent = 'forum_like_removed';
        break;
        
      case 'offers':
        if (event === 'INSERT') systemEvent = 'offer_created';
        else if (event === 'UPDATE') systemEvent = 'offer_updated';
        break;
        
      case 'creatives':
        if (event === 'INSERT') systemEvent = 'creative_created';
        else if (event === 'UPDATE') systemEvent = 'creative_updated';
        break;
        
      case 'notifications':
        if (event === 'INSERT') systemEvent = 'notification_created';
        break;
        
      case 'courses':
        if (event === 'UPDATE') systemEvent = 'course_updated';
        break;
        
      case 'lesson_progress':
        // Dispara evento de conclusão quando um registro de progresso é atualizado para completed=true
        if (event === 'UPDATE' && payload.new?.completed) {
          systemEvent = 'lesson_completed';
        }
        break;
        
      case 'user_badges':
        if (event === 'INSERT') systemEvent = 'badge_earned';
        break;
    }

    if (systemEvent) {
      this.notifySubscribers(systemEvent, payload);
    }
  }

  // Notificar todos os inscritos em um evento
  private notifySubscribers(event: RealtimeEvent, payload: any): void {
    const callbacks = this.subscriptions.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(payload);
        } catch (error) {
          console.error(`Erro no callback do evento ${event}:`, error);
        }
      });
    }
  }

  // Inscrever-se a notificações de um usuário específico
  subscribeToUserNotifications(userId: string, callback: RealtimeCallback): string {
    return this.subscribeToTable(
      'notifications',
      ['INSERT'],
      callback,
      `user_id=eq.${userId}`
    );
  }

  // Inscrever-se a posts do fórum
  subscribeToForumPosts(callback: RealtimeCallback): string {
    return this.subscribeToTable('forum_posts', ['INSERT', 'UPDATE'], callback);
  }

  // Inscrever-se a comentários de um post específico
  subscribeToPostComments(postId: string, callback: RealtimeCallback): string {
    return this.subscribeToTable(
      'forum_comments',
      ['INSERT'],
      callback,
      `post_id=eq.${postId}`
    );
  }

  // Inscrever-se a likes de posts
  subscribeToPostLikes(callback: RealtimeCallback): string {
    return this.subscribeToTable('forum_likes', ['INSERT', 'DELETE'], callback);
  }

  // Inscrever-se a novas ofertas
  subscribeToOffers(callback: RealtimeCallback): string {
    return this.subscribeToTable('offers', ['INSERT', 'UPDATE'], callback);
  }

  // Inscrever-se a novos criativos
  subscribeToCreatives(callback: RealtimeCallback): string {
    return this.subscribeToTable('creatives', ['INSERT', 'UPDATE'], callback);
  }

  // Inscrever-se a progresso do usuário
  subscribeToUserProgress(userId: string, callback: RealtimeCallback): string {
    return this.subscribeToTable(
      'lesson_progress',
      ['UPDATE'],
      callback,
      `user_id=eq.${userId}`
    );
  }

  // Inscrever-se a badges do usuário
  subscribeToUserBadges(userId: string, callback: RealtimeCallback): string {
    return this.subscribeToTable(
      'user_badges',
      ['INSERT'],
      callback,
      `user_id=eq.${userId}`
    );
  }

  // Inscrever-se a atualizações de cursos
  subscribeToCourseUpdates(callback: RealtimeCallback): string {
    return this.subscribeToTable('courses', ['UPDATE'], callback);
  }

  // Inscrever-se a atualizações de aulas (inclui INSERT para refletir novas aulas em tempo real)
  subscribeToLessonUpdates(callback: RealtimeCallback): string {
    return this.subscribeToTable('lessons', ['INSERT', 'UPDATE'], callback);
  }
}

// Instância global do serviço Realtime
export const realtimeService = new RealtimeService();

// Hook personalizado para usar Realtime em componentes
export const useRealtime = () => {
  return {
    subscribeToTable: realtimeService.subscribeToTable.bind(realtimeService),
    subscribeToEvent: realtimeService.subscribeToEvent.bind(realtimeService),
    unsubscribe: realtimeService.unsubscribe.bind(realtimeService),
    unsubscribeAll: realtimeService.unsubscribeAll.bind(realtimeService),
    subscribeToUserNotifications: realtimeService.subscribeToUserNotifications.bind(realtimeService),
    subscribeToForumPosts: realtimeService.subscribeToForumPosts.bind(realtimeService),
    subscribeToPostComments: realtimeService.subscribeToPostComments.bind(realtimeService),
    subscribeToPostLikes: realtimeService.subscribeToPostLikes.bind(realtimeService),
    subscribeToOffers: realtimeService.subscribeToOffers.bind(realtimeService),
    subscribeToCreatives: realtimeService.subscribeToCreatives.bind(realtimeService),
    subscribeToUserProgress: realtimeService.subscribeToUserProgress.bind(realtimeService),
    subscribeToUserBadges: realtimeService.subscribeToUserBadges.bind(realtimeService),
    subscribeToCourseUpdates: realtimeService.subscribeToCourseUpdates.bind(realtimeService),
    subscribeToLessonUpdates: realtimeService.subscribeToLessonUpdates.bind(realtimeService),
  };
};

// Hook para limpar inscrições quando o componente for desmontado
export const useRealtimeCleanup = (channelNames: string[]) => {
  return () => {
    channelNames.forEach(channelName => {
      realtimeService.unsubscribe(channelName);
    });
  };
};