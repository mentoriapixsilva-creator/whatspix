// Validates active offers with empty bot_link and prints a report
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Faltam variáveis de ambiente SUPABASE_URL e SUPABASE_ANON_KEY para validação.');
  process.exit(1);
}

const supabase = createClient(url, key);

(async () => {
  try {
    const { data, error } = await supabase
      .from('offers')
      .select('id, title, active, bot_link, category')
      .eq('active', true);
    if (error) throw error;

    const rows = data || [];
    const invalid = rows.filter(r => !r.bot_link || String(r.bot_link).trim() === '');
    const valid = rows.filter(r => r.bot_link && String(r.bot_link).trim() !== '');

    console.log('--- Relatório de Ofertas Ativas ---');
    console.log(`Total de ativas: ${rows.length}`);
    console.log(`Com bot_link válido: ${valid.length}`);
    console.log(`Sem bot_link: ${invalid.length}`);
    console.log('');

    if (invalid.length) {
      console.log('Ofertas ativas sem bot_link:');
      for (const r of invalid) {
        const title = r.title || r.id;
        console.log(`- ${title} (id=${r.id}) | categoria=${r.category || '—'}`);
      }
    } else {
      console.log('Todas as ofertas ativas possuem bot_link preenchido.');
    }
  } catch (e) {
    console.error('Falha ao validar ofertas:', e);
    process.exit(1);
  }
})();