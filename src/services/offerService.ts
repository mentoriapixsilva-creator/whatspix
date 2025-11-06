export interface Offer {
  id: string;
  name: string;
  description: string;
  category: string;
  botLink: string;
  conversionRate: string;
  status: 'active' | 'inactive';
  createdAt: string;
  showTestButton?: boolean;
  testLink?: string;
  _supabaseId?: string;
}

const DEFAULT_TEST_LINK = 'https://app.botprooficial.com.br/';

import { offersService } from './supabaseService';

function toOffer(row: any): Offer {
  return {
    id: row.id,
    name: row.title || row.name || 'Oferta',
    description: row.description || '',
    category: row.category || 'Geral',
    botLink: row.bot_link || 'https://wa.me/',
    conversionRate: row.conversion_rate || '0%',
    status: (row.active === false ? 'inactive' : 'active'),
    createdAt: (row.created_at || new Date().toISOString()).split('T')[0],
    showTestButton: row.show_test_button ?? true,
    testLink: row.test_link ?? DEFAULT_TEST_LINK,
    _supabaseId: row.id,
  };
}

export const offerService = {
  async loadOffers(): Promise<Offer[]> {
    const rows = await offersService.getAll();
    return (rows || []).map(toOffer);
  },
  async addOffer(input: { name: string; description?: string; category: string; botLink: string; showTestButton?: boolean; testLink?: string }): Promise<Offer> {
    const created = await offersService.createOffer({
      title: input.name,
      description: input.description,
      bot_link: input.botLink,
      category: input.category,
      conversion_rate: '0%',
      show_test_button: input.showTestButton ?? true,
      test_link: input.testLink ?? DEFAULT_TEST_LINK,
    } as any);
    return toOffer(created);
  },
  async updateOffer(id: string, updates: Partial<Offer>): Promise<Offer | null> {
    const updated = await offersService.updateOffer(id, {
      title: updates.name,
      description: updates.description,
      bot_link: updates.botLink,
      category: updates.category,
      conversion_rate: updates.conversionRate,
      show_test_button: updates.showTestButton,
      test_link: updates.testLink,
    } as any);
    return updated ? toOffer(updated) : null;
  },
  async deleteOffer(id: string): Promise<boolean> {
    await offersService.deleteOffer(id);
    window.dispatchEvent(new CustomEvent('offersUpdated'));
    return true;
  }
};