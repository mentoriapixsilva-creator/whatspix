// Serviço de favoritos/salvos unificado para aulas, ofertas e módulos
// Persistência exclusivamente no Supabase

import { supabase } from '../lib/supabase';
import { auditService } from './auditService';

export type SavedType = 'lesson' | 'offer' | 'module';

export type SavedItem =
  | { id: string; type: 'lesson'; courseId: string; lessonId: string; createdAt: string }
  | { id: string; type: 'offer'; offerId: string; createdAt: string }
  | { id: string; type: 'module'; courseId: string; moduleId: number; createdAt: string };

async function getUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (!user) throw new Error('Usuário não autenticado');
  return user.id;
}

function mapRow(row: any): SavedItem {
  if (row.type === 'offer') {
    return { id: row.id, type: 'offer', offerId: row.offer_id, createdAt: row.created_at };
  }
  if (row.type === 'lesson') {
    return { id: row.id, type: 'lesson', courseId: row.course_id, lessonId: String(row.lesson_id), createdAt: row.created_at };
  }
  // module
  return { id: row.id, type: 'module', courseId: row.course_id, moduleId: Number(row.module_id), createdAt: row.created_at };
}

export const favoritesService = {
  async getAll(): Promise<SavedItem[]> {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('saved_items')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapRow);
  },

  async getByType(type: SavedType): Promise<SavedItem[]> {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('saved_items')
      .select('*')
      .eq('user_id', userId)
      .eq('type', type)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapRow);
  },

  async isLessonSaved(courseId: string, lessonId: string): Promise<boolean> {
    const userId = await getUserId();
    const { count, error } = await supabase
      .from('saved_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('type', 'lesson')
      .eq('course_id', courseId)
      .eq('lesson_id', lessonId);
    if (error) throw error;
    return (count || 0) > 0;
  },

  async isOfferSaved(offerId: string): Promise<boolean> {
    const userId = await getUserId();
    const { count, error } = await supabase
      .from('saved_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('type', 'offer')
      .eq('offer_id', offerId);
    if (error) throw error;
    return (count || 0) > 0;
  },

  async isModuleSaved(courseId: string, moduleId: number): Promise<boolean> {
    const userId = await getUserId();
    const { count, error } = await supabase
      .from('saved_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('type', 'module')
      .eq('course_id', courseId)
      .eq('module_id', moduleId);
    if (error) throw error;
    return (count || 0) > 0;
  },

  async addLesson(courseId: string, lessonId: string): Promise<SavedItem> {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('saved_items')
      .insert([{ user_id: userId, type: 'lesson', course_id: courseId, lesson_id: lessonId }])
      .select('*')
      .single();
    if (error) throw error;
    const item = mapRow(data);
    auditService.log('favorite_added', { userId, entity_type: 'lesson', entity_id: data.id, payload: { course_id: courseId, lesson_id: lessonId } });
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
    return item;
  },

  async removeLesson(courseId: string, lessonId: string): Promise<void> {
    const userId = await getUserId();
    const { error } = await supabase
      .from('saved_items')
      .delete()
      .eq('user_id', userId)
      .eq('type', 'lesson')
      .eq('course_id', courseId)
      .eq('lesson_id', lessonId);
    if (error) throw error;
    auditService.log('favorite_removed', { userId, entity_type: 'lesson', payload: { course_id: courseId, lesson_id: lessonId } });
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
  },

  async addOffer(offerId: string): Promise<SavedItem> {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('saved_items')
      .insert([{ user_id: userId, type: 'offer', offer_id: offerId }])
      .select('*')
      .single();
    if (error) throw error;
    const item = mapRow(data);
    auditService.log('favorite_added', { userId, entity_type: 'offer', entity_id: data.id, payload: { offer_id: offerId } });
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
    return item;
  },

  async removeOffer(offerId: string): Promise<void> {
    const userId = await getUserId();
    const { error } = await supabase
      .from('saved_items')
      .delete()
      .eq('user_id', userId)
      .eq('type', 'offer')
      .eq('offer_id', offerId);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
  },

  async addModule(courseId: string, moduleId: number): Promise<SavedItem> {
    const userId = await getUserId();
    const { data, error } = await supabase
      .from('saved_items')
      .insert([{ user_id: userId, type: 'module', course_id: courseId, module_id: moduleId }])
      .select('*')
      .single();
    if (error) throw error;
    const item = mapRow(data);
    auditService.log('favorite_added', { userId, entity_type: 'module', entity_id: data.id, payload: { course_id: courseId, module_id: moduleId } });
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
    return item;
  },

  async removeModule(courseId: string, moduleId: number): Promise<void> {
    const userId = await getUserId();
    const { error } = await supabase
      .from('saved_items')
      .delete()
      .eq('user_id', userId)
      .eq('type', 'module')
      .eq('course_id', courseId)
      .eq('module_id', moduleId);
    if (error) throw error;
    auditService.log('favorite_removed', { userId, entity_type: 'module', payload: { course_id: courseId, module_id: moduleId } });
    window.dispatchEvent(new CustomEvent('savedItemsUpdated'));
  }
};