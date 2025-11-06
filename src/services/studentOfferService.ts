import { offerService, type Offer } from './offerService';
import { auditService } from './auditService';
import { studentOffersService } from './supabaseService';

export interface AssignmentMap {
  [studentId: string]: string[]; // offer IDs
}

export interface AssignmentLog {
  id: string;
  studentId: string;
  offerId: string;
  action: 'assign' | 'unassign' | 'set';
  timestamp: string;
  actor?: string; // opcional: id ou nome do admin
}

// Integração somente com Supabase: sem armazenamento local

export const studentOfferService = {
  async loadAssignments(): Promise<AssignmentMap> {
    const rows = await studentOffersService.getAssignments();
    const map: AssignmentMap = {};
    (rows || []).forEach((row: any) => {
      const sid = row.user_id;
      map[sid] = map[sid] || [];
      map[sid].push(row.offer_id);
    });
    return map;
  },

  getOffersForStudent(studentId: string): Offer[] {
    // Aviso: consulta local a offers; para produção usar offersService do Supabase
    // Aqui mantemos compatibilidade com a UI
    // Em telas que já usam offersService, prefira buscar diretamente no Supabase
    // Esta função tenta resolver com dados locais existentes
    const offerIds: string[] = [];
    const offers = offerService.loadOffers();
    return offers.filter(o => offerIds.includes(o.id));
  },

  async setAssignments(studentId: string, offerIds: string[], actor?: string): Promise<void> {
    auditService.log('assign', { userId: actor, notes: `set:${studentId}:${offerIds.join(',')}` });
    const rows = await studentOffersService.getAssignmentsForUser(studentId);
    const existingIds = new Set((rows || []).map((r: any) => r.offer_id));
    const desired = new Set(offerIds);
    const removals = [...existingIds].filter(id => !desired.has(id));
    const additions = [...desired].filter(id => !existingIds.has(id));
    await Promise.all([
      ...removals.map(id => studentOffersService.unassignOffer(studentId, id)),
      ...additions.map(id => studentOffersService.assignOffer(studentId, id)),
    ]);
    window.dispatchEvent(new CustomEvent('assignmentsUpdated'));
  },

  async addAssignment(studentId: string, offerId: string, actor?: string): Promise<void> {
    await studentOffersService.assignOffer(studentId, offerId);
    auditService.log('assign', { userId: actor, offerId, notes: `student=${studentId}` });
    window.dispatchEvent(new CustomEvent('assignmentsUpdated'));
  },

  async removeAssignment(studentId: string, offerId: string, actor?: string): Promise<void> {
    await studentOffersService.unassignOffer(studentId, offerId);
    auditService.log('unassign', { userId: actor, offerId, notes: `student=${studentId}` });
    window.dispatchEvent(new CustomEvent('assignmentsUpdated'));
  },

  async loadLogs(): Promise<AssignmentLog[]> {
    // Logs de auditoria devem ser consultados na tabela audit_logs via serviço dedicado
    return [];
  }
};