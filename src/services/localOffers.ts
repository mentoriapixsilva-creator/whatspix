const KEY = 'whatspix_offers_db';

type Row = {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  nicho?: string;
  bot_link?: string;
  price_cents?: number;
  currency?: string;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
  show_test_button?: boolean;
  test_link?: string;
  image_url?: string;
};

function readAll(): Row[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(rows: Row[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
    window.dispatchEvent(new CustomEvent('offersUpdated'));
  } catch {}
}

function genId() {
  try {
    return crypto.randomUUID();
  } catch {
    return String(Date.now());
  }
}

export const localOffers = {
  async getAll(): Promise<Row[]> {
    return readAll();
  },
  async create(input: Partial<Row>): Promise<Row> {
    const now = new Date().toISOString();
    const row: Row = {
      id: genId(),
      title: input.title || 'Oferta',
      description: input.description || '',
      category: input.category || 'Geral',
      nicho: input.nicho,
      bot_link: (input.bot_link || '').trim(),
      price_cents: input.price_cents,
      currency: input.currency || 'BRL',
      active: input.active !== false,
      created_at: now,
      updated_at: now,
      show_test_button: input.show_test_button ?? true,
      test_link: input.test_link || 'https://app.botprooficial.com.br/',
      image_url: input.image_url,
    };
    const rows = readAll();
    rows.unshift(row);
    writeAll(rows);
    return row;
  },
  async update(id: string, patch: Partial<Row>): Promise<Row | null> {
    const rows = readAll();
    const idx = rows.findIndex(r => r.id === id);
    if (idx === -1) return null;
    const merged = { ...rows[idx], ...patch, updated_at: new Date().toISOString() } as Row;
    rows[idx] = merged;
    writeAll(rows);
    return merged;
  },
  async delete(id: string): Promise<boolean> {
    const rows = readAll();
    const next = rows.filter(r => r.id !== id);
    writeAll(next);
    return rows.length !== next.length;
  }
};