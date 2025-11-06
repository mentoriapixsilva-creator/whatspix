import { describe, it, expect } from 'vitest';
import { logger } from '../services/logger';
import { mockSupabaseClient } from '../services/mockSupabaseClient';

describe('Logger - últimas 10 entradas', () => {
  it('imprime as 10 entradas mais recentes', async () => {
    // Gera algumas entradas reais (calls ao mock client caem em fallback local e logam)
    try {
      await mockSupabaseClient.getCourses();
      await mockSupabaseClient.getModules();
      await mockSupabaseClient.getLessons();
    } catch {
      // Ignora erros de rede do mock API, fallback já gera logs
    }

    // Se ainda houver poucas entradas, semeia logs adicionais
    const existing = logger.getLogs();
    if ((existing?.length ?? 0) < 10) {
      const need = 10 - (existing?.length ?? 0);
      for (let i = 0; i < need; i++) {
        logger.log('info', 'test:seed', `Seed log ${i + 1}`);
      }
    }

    const logs = logger.getLogs();
    const last10 = logs.slice(-10);

    // Imprime os 10 logs mais recentes de forma legível
    console.log('\nÚltimos 10 logs:\n' + JSON.stringify(last10, null, 2));

    expect(last10.length).toBe(10);
    // Sanidade: cada entrada possui nível, escopo, mensagem e timestamp
    for (const entry of last10) {
      expect(entry.level).toBeDefined();
      expect(entry.scope).toBeDefined();
      expect(entry.message).toBeDefined();
      expect(entry.timestamp).toBeDefined();
    }
  });
});