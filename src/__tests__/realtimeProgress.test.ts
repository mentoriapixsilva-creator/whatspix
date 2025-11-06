import { describe, it, expect, vi } from 'vitest';

// Mock do supabase channel para capturar configurações de inscrição
const collected: any[] = [];
vi.mock('../lib/supabase', () => {
  const mockChannel = (name: string) => ({
    on: (eventType: string, config: any, callback: Function) => {
      collected.push({ name, eventType, config });
      // chama callback com payload fake
      callback({ new: {}, old: {}, table: config.table, eventType: config.event });
      return mockChannel(name);
    },
    subscribe: (cb: Function) => {
      cb('SUBSCRIBED');
      return { status: 'SUBSCRIBED' } as any;
    }
  });
  return {
    supabase: {
      channel: mockChannel,
      removeChannel: vi.fn()
    },
    // Helper para o teste acessar configs coletadas
    getCollectedConfigs: () => collected,
  };
});

import { realtimeService } from '../services/realtimeService';
import { getCollectedConfigs } from '../lib/supabase';

describe('RealtimeService - subscribeToUserProgress', () => {
  it('inscreve na tabela correta (lesson_progress) com filtro por user_id', () => {
    const userId = 'user-123';
    const channelName = realtimeService.subscribeToUserProgress(userId, vi.fn());
    expect(channelName).toMatch(/lesson_progress_/);

    const configs = getCollectedConfigs();
    // Deve ter registrado pelo menos um on() com tabela lesson_progress
    const hasLessonProgress = configs.some((c: any) => c.config?.table === 'lesson_progress');
    expect(hasLessonProgress).toBe(true);

    // Verifica filtro
    const progressConfig = configs.find((c: any) => c.config?.table === 'lesson_progress');
    expect(progressConfig?.config?.filter).toBe(`user_id=eq.${userId}`);
    // Verifica eventos
    expect(progressConfig?.config?.event).toBe('UPDATE');
  });
});