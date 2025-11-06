import React, { useEffect, useMemo, useRef, useState } from 'react';
import { logger } from '../services/logger';
import { monitoringService } from '../services/monitoringService';
import { storageService } from '../services/storageService';

type ModuleLike = {
  id: number | string;
  name?: string;
  title?: string;
  image_url?: string | null;
  image?: string | null; // legacy/app_settings
  lessons?: Array<any>;
};

type Props = {
  module: ModuleLike;
  className?: string;
  // When true, renders blurred backdrop variant (header cover)
  backdrop?: boolean;
  // Optional inline fallback (SVG gradient)
  fallbackSvg?: string;
};

function getYouTubeId(url?: string): string | null {
  if (!url) return null;
  try {
    const u = String(url).trim();
    if (u.startsWith('EMBED::')) return null;
    const match = u.match(/(?:v=|\/vi\/|youtu\.be\/|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{6,})/);
    return match ? match[1] : null;
  } catch { return null; }
}

function getYouTubeThumbs(id: string): string[] {
  return [
    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  ];
}

function isValidImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const u = String(url).trim();
  return (
    u.startsWith('http://') ||
    u.startsWith('https://') ||
    u.startsWith('blob:') ||
    u.startsWith('data:image/')
  );
}

function parseSupabaseBucketAndKey(url: string): { bucket: string; key: string } | null {
  try {
    const u = new URL(url);
    if (!/supabase|storage/i.test(u.host + u.pathname)) return null;
    // Patterns: /object/public/<bucket>/<key> or /object/sign/<token>/<bucket>/<key>
    const m = u.pathname.match(/\/object\/(?:public|sign\/[A-Za-z0-9_.-]+)\/([^/]+)\/(.*)$/);
    if (m && m[1] && m[2]) {
      return { bucket: m[1], key: m[2] };
    }
    return null;
  } catch {
    return null;
  }
}

function buildCandidates(mod: ModuleLike): string[] {
  const list: string[] = [];
  if (isValidImageUrl(mod.image_url)) list.push(String(mod.image_url));
  if (isValidImageUrl(mod.image)) list.push(String(mod.image));
  // Removido: fallback de thumbnail do YouTube. A capa do módulo
  // deve ser exclusivamente a imagem definida pelo admin (image_url ou image).
  return list;
}

export const ModuleCoverImage: React.FC<Props> = ({ module, className, backdrop, fallbackSvg }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState<boolean>(false);
  const tried = useRef<Set<string>>(new Set());

  const candidates = useMemo(() => buildCandidates(module), [module]);
  // Rótulo não-URL (emoji/texto) para fallback visual quando não houver imagem
  const nonUrlLabel = useMemo(() => {
    const raw = String(module?.image || '').trim();
    if (!raw) return null;
    if (isValidImageUrl(raw)) return null;
    return raw;
  }, [module?.image]);

  useEffect(() => {
    setFailed(false);
    tried.current.clear();
    const next = candidates.find((c) => isValidImageUrl(c)) || null;
    setSrc(next);
    if (!next) {
      setFailed(true);
      logger.log('warn', 'ModuleCoverImage', 'Sem candidatos de imagem', { moduleId: module.id });
      monitoringService.reportError({
        type: 'error',
        message: `Nenhum candidato de imagem para módulo ${module.id}`,
        ts: new Date().toISOString(),
      });
    }
  }, [candidates, module.id]);

  const onError = () => {
    const current = src || '';
    tried.current.add(current);
    logger.log('error', 'ModuleCoverImage', 'Falha ao carregar imagem', { moduleId: module.id, url: current });
    monitoringService.reportError({
      type: 'error',
      message: `Falha ao carregar imagem do módulo ${module.id}`,
      route: window.location.pathname,
      ts: new Date().toISOString(),
    });
    // Se a URL atual vier de Supabase e não estiver pública, tentar URL assinada
    (async () => {
      try {
        const bk = parseSupabaseBucketAndKey(current);
        if (bk) {
          const signed = await storageService.getSignedUrl(bk.bucket as any, bk.key);
          if (signed && !tried.current.has(signed)) {
            setSrc(signed);
            return;
          }
        }
      } catch (e) {
        // silencia erros de políticas; seguirá para próximos candidatos
      }
      const next = candidates.find((c) => !tried.current.has(c)) || null;
      if (next) {
        setSrc(next);
      } else {
        setFailed(true);
      }
    })();
  };

  const alt = (module.name || module.title || 'Módulo').trim() || 'Módulo';
  const fallback = fallbackSvg || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='%23075e54'/><stop offset='100%' stop-color='%23128c7e'/></linearGradient></defs><rect width='100%' height='100%' fill='url(%23g)'/></svg>";

  if (!src || failed) {
    if (backdrop) {
      return (
        <div className={`absolute inset-0 bg-gradient-to-br from-[#075e54] to-[#128c7e] ${className || ''}`} data-testid="module-cover-fallback">
          {nonUrlLabel ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-white/70 text-7xl drop-shadow-sm select-none" aria-hidden>
                {nonUrlLabel}
              </span>
            </div>
          ) : null}
        </div>
      );
    }
    return (
      <div className={`bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center ${className || ''}`} data-testid="module-cover-fallback">
        {nonUrlLabel ? (
          <span className="text-white/80 text-5xl drop-shadow-sm select-none" aria-hidden>
            {nonUrlLabel}
          </span>
        ) : (
          <img src={fallback} alt="Fallback" className={className || ''} />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className || ''}
      loading="lazy"
      decoding="async"
      onError={onError}
    />
  );
};

export default ModuleCoverImage;