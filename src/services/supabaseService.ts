import { supabase } from '../lib/supabase';
import { localOffers } from './localOffers';
import { simpleHash } from '../utils/simpleHash';

// Serviços de produção: integração completa com Supabase

// Perfis (alunos/usuários)
export const profilesService = {
  async getAll() {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
  async getById(id: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },
  async updateProfile(id: string, patch: Record<string, any>) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }
};

export const coursesService = {
  async getAll() {
    return await supabase.from('courses').select('*').order('created_at', { ascending: false });
  },
  async getCourseById(id: string) {
    return await supabase.from('courses').select('*').eq('id', id).single();
  },
  async getPublishedCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
  async getOrCreateDefaultCourse() {
    // Curso padrão para conter módulos/aulas da UI
    const { data: existing, error } = await supabase
      .from('courses')
      .select('*')
      .eq('slug', 'conteudo')
      .limit(1);
    if (error) throw error;
    if (existing && existing.length > 0) {
      // Garantir que o curso padrão não apareça como ativo para alunos
      const course = existing[0];
      if (course.status !== 'draft') {
        const { data: updated, error: updErr } = await supabase
          .from('courses')
          .update({ status: 'draft', updated_at: new Date().toISOString() })
          .eq('id', course.id)
          .select('*')
          .single();
        if (updErr) throw updErr;
        return updated;
      }
      return course;
    }
    const { data: created, error: createErr } = await supabase
      .from('courses')
      .insert([{
        title: 'Conteúdo',
        slug: 'conteudo',
        description: 'Container interno para módulos',
        status: 'draft',
      }])
      .select('*')
      .single();
    if (createErr) throw createErr;
    return created;
  },
  async createCourse(input: { title: string; slug: string; description?: string; thumbnail_url?: string; status?: 'draft'|'published'|'archived' }) {
    return await supabase
      .from('courses')
      .insert([{ ...input }])
      .select('*')
      .single();
  },
  async updateCourse(id: string, patch: Record<string, any>) {
    return await supabase
      .from('courses')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
  },
  async deleteCourse(id: string) {
    return await supabase.from('courses').delete().eq('id', id);
  }
};

export const modulesService = {
  async getCourseModules(courseId: string) {
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .eq('course_id', courseId)
      .order('position', { ascending: true });
    if (error) throw error;
    return data || [];
  },
  async getById(id: string) {
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },
  async createModule(input: { course_id: string; title: string; position?: number }) {
    const { data, error } = await supabase
      .from('modules')
      .insert([{ ...input }])
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async updateModule(id: string, patch: { title?: string; position?: number; image_url?: string | null }) {
    const { data, error } = await supabase
      .from('modules')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async deleteModule(id: string) {
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw error;
    return true;
  }
};

export const lessonsService = {
  async getModuleLessons(moduleId: string) {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('module_id', moduleId)
      .order('position', { ascending: true });
    if (error) throw error;
    return data || [];
  },
  async getLessonsByModuleIds(moduleIds: string[]) {
    if (!Array.isArray(moduleIds) || moduleIds.length === 0) return [];
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .in('module_id', moduleIds)
      .order('position', { ascending: true });
    if (error) throw error;
    return data || [];
  },
  async getRecentLessons(limit = 5) {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },
  async createLesson(input: { module_id: string; title: string; video_url?: string; duration_seconds?: number; position?: number; materials_path?: string }) {
    const { data, error } = await supabase
      .from('lessons')
      .insert([{ ...input }])
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async updateLesson(id: string, patch: { title?: string; video_url?: string; duration_seconds?: number; position?: number; materials_path?: string }) {
    const { data, error } = await supabase
      .from('lessons')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async deleteLesson(id: string) {
    const { error } = await supabase.from('lessons').delete().eq('id', id);
    if (error) throw error;
    return true;
}
};

// Simple students service (no authentication required)
export const simpleStudentsService = {
  async getAll() {
    const { data, error } = await supabase
      .from('simple_students')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getByEmail(email: string) {
    const { data, error } = await supabase
      .from('simple_students')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async create(student: { email: string; password: string; name: string; phone?: string }) {
    const passwordHash = simpleHash(student.password);
    
    const { data, error } = await supabase
      .from('simple_students')
      .insert({
        email: student.email.toLowerCase(),
        password_hash: passwordHash,
        name: student.name,
        phone: student.phone,
        status: 'active'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: { name?: string; phone?: string; status?: string }) {
    const { data, error } = await supabase
      .from('simple_students')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Simple student offers service (links simple students to offers)
export const simpleStudentOffersService = {
  async getByStudentId(studentId: string) {
    const { data, error } = await supabase
      .from('simple_student_offers')
      .select(`
        *,
        offers:offer_id (
          id,
          title,
          description,
          price,
          status
        )
      `)
      .eq('simple_student_id', studentId)
      .eq('status', 'active');
    
    if (error) throw error;
    return data || [];
  },

  async assignOffer(studentId: string, offerId: string) {
    const { data, error } = await supabase
      .from('simple_student_offers')
      .insert({
        simple_student_id: studentId,
        offer_id: offerId,
        status: 'active'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async removeOffer(studentId: string, offerId: string) {
    const { error } = await supabase
      .from('simple_student_offers')
      .delete()
      .eq('simple_student_id', studentId)
      .eq('offer_id', offerId);
    
    if (error) throw error;
  },

  async updateStatus(studentId: string, offerId: string, status: 'active' | 'inactive' | 'completed') {
    const { data, error } = await supabase
      .from('simple_student_offers')
      .update({ status })
      .eq('simple_student_id', studentId)
      .eq('offer_id', offerId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getStudentsByOfferId(offerId: string) {
    const { data, error } = await supabase
      .from('simple_student_offers')
      .select(`
        *,
        simple_students:simple_student_id (
          id,
          email,
          name,
          phone,
          status
        )
      `)
      .eq('offer_id', offerId)
      .eq('status', 'active');
    
    if (error) throw error;
    return data || [];
  }
};

// Ofertas comerciais (Supabase)
export const offersService = {
  async getAll() {
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
  async createOffer(input: { title: string; description?: string; price_cents?: number; currency?: string; active?: boolean; course_id?: string | null; bot_link?: string; category?: string; conversion_rate?: string; show_test_button?: boolean; test_link?: string }) {
    const payload = {
      title: input.title,
      description: input.description ?? '',
      price_cents: input.price_cents ?? 0,
      currency: input.currency ?? 'BRL',
      // extras
      bot_link: input.bot_link,
      category: input.category ?? 'Geral',
      conversion_rate: input.conversion_rate ?? '0%',
      show_test_button: input.show_test_button ?? true,
      test_link: input.test_link ?? 'https://app.botprooficial.com.br/',
      active: input.active ?? true,
      course_id: input.course_id ?? null
    };
    const { data, error } = await supabase
      .from('offers')
      .insert([payload])
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async updateOffer(id: string, patch: Record<string, any>) {
    // Somente colunas válidas da tabela 'offers'
    const allowed: Record<string, any> = {
      title: patch.title,
      description: patch.description,
      price_cents: patch.price_cents,
      currency: patch.currency,
      bot_link: patch.bot_link,
      category: patch.category,
      conversion_rate: patch.conversion_rate,
      show_test_button: patch.show_test_button,
      test_link: patch.test_link,
      active: patch.active,
      course_id: patch.course_id,
      updated_at: new Date().toISOString()
    };
    Object.keys(allowed).forEach((k) => {
      if (allowed[k] === undefined) delete allowed[k];
    });
    const { data, error } = await supabase
      .from('offers')
      .update(allowed)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async deleteOffer(id: string) {
    const { error } = await supabase.from('offers').delete().eq('id', id);
    if (error) throw error;
    return true;
  }
};

// Associação aluno-oferta (Supabase)
export const studentOffersService = {
  async getAssignments() {
    const { data, error } = await supabase
      .from('student_offers')
      .select('*')
      .order('purchased_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
  async getAssignmentsForUser(userId: string) {
    const { data, error } = await supabase
      .from('student_offers')
      .select('*')
      .eq('user_id', userId);
    if (error) throw error;
    return data || [];
  },
  async assignOffer(userId: string, offerId: string, status: 'pending' | 'paid' | 'cancelled' | 'refunded' = 'pending') {
    const { data, error } = await supabase
      .from('student_offers')
      .insert([{ user_id: userId, offer_id: offerId, status }])
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },
  async unassignOffer(userId: string, offerId: string) {
    const { error } = await supabase
      .from('student_offers')
      .delete()
      .eq('user_id', userId)
      .eq('offer_id', offerId);
    if (error) throw error;
    return true;
  }
};

// Configurações da Aplicação (Supabase)
// Tabela esperada: app_settings (key text primary key unique, value jsonb, updated_at timestamptz)
export const appSettingsService = {
  async getSetting<T = any>(key: string): Promise<T | null> {
    try {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', key)
        .single();
      return (data?.value as T) ?? null;
    } catch (e) {
      console.warn('Falha ao buscar configuração no Supabase:', e);
      return null;
    }
  },
  async setSetting(key: string, value: any): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) throw error;
      return true;
    } catch (e) {
      console.warn('Falha ao salvar configuração no Supabase:', e);
      return false;
    }
  }
};