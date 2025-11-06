import { useEffect, useRef, useState } from 'react';

type Props = {
  html: string;
  className?: string;
};

// Renderiza código embed HTML fornecido pelo admin.
// Observação: React não executa <script> ao inserir innerHTML; por isso,
// extraímos o src do script do snippet e injetamos manualmente.
export default function EmbedHtmlPlayer({ html, className }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setLoading(true);
    if (!containerRef.current) return;

    // Limpa o container
    containerRef.current.innerHTML = '';

    try {
      // Normaliza o HTML para evitar URLs com crases/backticks em src
      const normalizedHtml = normalizeEmbedHtml(html);

      // Parseia o HTML para capturar <script> separadamente
      const parser = new DOMParser();
      const doc = parser.parseFromString(normalizedHtml, 'text/html');

      // Adiciona nós que não são <script>
      Array.from(doc.body.childNodes).forEach((node) => {
        if (node.nodeName.toLowerCase() !== 'script') {
          containerRef.current!.appendChild(node.cloneNode(true));
        }
      });

      const scripts = Array.from(doc.querySelectorAll('script'));
      let pendingLoads = 0;

      const done = () => {
        if (pendingLoads <= 0) setLoading(false);
      };

      scripts.forEach((sc) => {
        // Script externo via src
        const src = sc.getAttribute('src');
        if (src) {
          // Evitar duplicidade
          const exists = document.querySelector(`script[data-embed-src="${CSS.escape(src)}"]`);
          if (!exists) {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.dataset.embedSrc = src;
            s.onload = () => { pendingLoads--; done(); };
            s.onerror = () => { pendingLoads--; setError('Falha ao carregar script do player.'); done(); };
            pendingLoads++;
            document.head.appendChild(s);
          }
        } else {
          // Executa script inline do snippet (necessário para players que inicializam dinamicamente)
          let inline = sc.innerHTML || '';
          // Normaliza padrões como: s.src=" `https://...player.js` " => s.src="https://...player.js"
          inline = normalizeInlineScript(inline);
          if (inline.trim()) {
            const s = document.createElement('script');
            s.type = sc.getAttribute('type') || 'text/javascript';
            s.textContent = inline;
            s.onload = () => done();
            s.onerror = () => { setError('Erro ao executar script inline do embed.'); done(); };
            document.body.appendChild(s);
          }
        }
      });

      // Caso não haja scripts, finalizar loading
      if (scripts.length === 0) setLoading(false);

      // Garantia de término (timeout de segurança)
      const t = setTimeout(() => setLoading(false), 3000);
      return () => clearTimeout(t);
    } catch (e: any) {
      console.error('Erro ao processar embed:', e);
      setError('Não foi possível carregar o vídeo embed.');
      setLoading(false);
    }
  }, [html]);

  // Observa iframes adicionados pelo script para garantir permissões de autoplay e fullscreen
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const applyIframeAttrs = (el: Element) => {
      if (el.tagName.toLowerCase() === 'iframe') {
        const iframe = el as HTMLIFrameElement;
        iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
        iframe.setAttribute('allowfullscreen', 'true');
      }
    };
    const obs = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((n) => {
          if (n instanceof Element) {
            applyIframeAttrs(n);
            // Em caso de estrutura aninhada
            n.querySelectorAll('iframe').forEach(applyIframeAttrs);
          }
        });
      });
    });
    obs.observe(root, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [html]);

  return (
    <div className={className} style={{ position: 'relative' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {loading && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.25)', pointerEvents: 'none' }}>
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white" />
        </div>
      )}
      {error && (
        <div style={{ position: 'absolute', bottom: 8, left: 8, right: 8 }} className="text-red-500 text-sm bg-white/80 rounded px-3 py-2">
          {error}
        </div>
      )}
    </div>
  );
}

// Mantida para possível uso futuro
function extractScriptSrc(html: string): string | null {
  const m1 = html.match(/src\s*=\s*"(https?:[^\"]+player\.js)"/i);
  if (m1 && m1[1]) return m1[1];
  const m2 = html.match(/src\s*=\s*'(https?:[^']+player\.js)'/i);
  if (m2 && m2[1]) return m2[1];
  const m3 = html.match(/`(https?:[^`]+player\.js)`/i);
  if (m3 && m3[1]) return m3[1];
  return null;
}

function normalizeEmbedHtml(raw: string): string {
  let out = raw;
  // Corrige src com crases dentro de atributos
  out = out.replace(/src\s*=\s*"\s*`([^`]+)`\s*"/g, 'src="$1"');
  out = out.replace(/src\s*=\s*'\s*`([^`]+)`\s*'/g, "src='$1'");
  // Corrige template literal puro em atributos (raro)
  out = out.replace(/src\s*=\s*`([^`]+)`/g, 'src="$1"');
  return out;
}

function normalizeInlineScript(code: string): string {
  let c = code;
  // s.src=" `https://...` "  -> s.src="https://..."
  c = c.replace(/\.src\s*=\s*"\s*`([^`]+)`\s*"/g, '.src="$1"');
  c = c.replace(/\.src\s*=\s*'\s*`([^`]+)`\s*'/g, ".src='$1'");
  // s.src=`https://...` -> s.src="https://..."
  c = c.replace(/\.src\s*=\s*`([^`]+)`/g, '.src="$1"');
  return c;
}