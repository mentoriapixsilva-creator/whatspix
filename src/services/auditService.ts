import { supabase } from '../lib/supabase';
const SILENT_AUDIT = (import.meta.env.VITE_SILENT_AUDIT === 'true' || import.meta.env.VITE_SILENT_AUDIT === '1');

export type AuditAction = string;

export interface AuditEvent {
  id: string;
  action: AuditAction;
  userId?: string;
  offerId?: string;
  timestamp: string;
  notes?: string;
}

// Persistência apenas no Supabase

export const auditService = {
  async log(action: AuditAction, payload: Record<string, any> = {}) {
    try {
      await supabase
        .from('audit_logs')
        .insert([{ action, actor_id: payload.userId, entity_type: payload.entity_type, entity_id: payload.entity_id, payload }]);
    } catch (e) {
      // Em caso de falha, silenciar para não quebrar UX. Opcionalmente logar em debug.
      if (!SILENT_AUDIT) {
        console.debug('Falha ao registrar auditoria no Supabase (silenciado):', e);
      }
    }
  },

  async getAll(): Promise<AuditEvent[]> {
    try {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });
      return (data || []).map((row: any) => ({
        id: row.id,
        action: row.action,
        userId: row.actor_id,
        timestamp: row.created_at,
        notes: row.payload?.notes,
      }));
    } catch (e) {
      if (!SILENT_AUDIT) {
        console.debug('Falha ao buscar auditoria (silenciado):', e);
      }
      return [];
    }
  },

  async getByUser(userId: string): Promise<AuditEvent[]> {
    try {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('actor_id', userId)
        .order('created_at', { ascending: false });
      return (data || []).map((row: any) => ({
        id: row.id,
        action: row.action,
        userId: row.actor_id,
        timestamp: row.created_at,
        notes: row.payload?.notes,
      }));
    } catch (e) {
      if (!SILENT_AUDIT) {
        console.debug('Falha ao buscar auditoria por usuário (silenciado):', e);
      }
      return [];
    }
  },

  async clear() {
    // Opcional: não expor limpeza total em produção
  }
};