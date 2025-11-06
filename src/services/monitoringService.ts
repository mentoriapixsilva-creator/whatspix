import { supabase } from '../lib/supabase';
import { auditService } from './auditService';

type HeartbeatPayload = {
  type: 'heartbeat';
  route?: string;
  userId?: string;
  env: 'production' | 'development';
  ts: string;
};

type ErrorPayload = {
  type: 'error';
  message: string;
  stack?: string;
  route?: string;
  userId?: string;
  ts: string;
};

const USE_SUPABASE = (import.meta.env.VITE_USE_SUPABASE_AUTH === 'true' || import.meta.env.VITE_USE_SUPABASE_AUTH === '1');

export const monitoringService = {
  async sendHeartbeat(payload: HeartbeatPayload) {
    const data = { ...payload };
    try {
      if (USE_SUPABASE) {
        await supabase.from('audit_logs').insert({
          action: 'heartbeat',
          user_id: data.userId ?? null,
          notes: JSON.stringify({ route: data.route, env: data.env }),
          created_at: data.ts,
        });
      } else {
        auditService.log('heartbeat', { userId: data.userId ?? 'anonymous', notes: `route=${data.route}; env=${data.env}` });
      }
    } catch (err) {
      // Falha ao enviar heartbeat não deve quebrar app
      if (!(import.meta.env.VITE_SILENT_AUDIT === 'true' || import.meta.env.VITE_SILENT_AUDIT === '1')) {
        console.debug('Falha ao registrar heartbeat (silenciado)', err);
      }
    }
  },

  async reportError(payload: ErrorPayload) {
    const data = { ...payload };
    try {
      if (USE_SUPABASE) {
        await supabase.from('audit_logs').insert({
          action: 'error',
          user_id: data.userId ?? null,
          notes: JSON.stringify({ message: data.message, stack: data.stack, route: data.route }),
          created_at: data.ts,
        });
      } else {
        auditService.log('error', { userId: data.userId ?? 'anonymous', notes: `${data.message}` });
      }
    } catch (err) {
      if (!(import.meta.env.VITE_SILENT_AUDIT === 'true' || import.meta.env.VITE_SILENT_AUDIT === '1')) {
        console.debug('Falha ao registrar erro (silenciado)', err);
      }
    }
  },
};

export const startMonitoring = (getContext: () => { userId?: string; route?: string }) => {
  const env: 'production' | 'development' = (import.meta.env.MODE === 'production' ? 'production' : 'development');
  const intervalMs = 5 * 60 * 1000; // 5 minutos
  // Heartbeat imediato
  const ctx = getContext();
  monitoringService.sendHeartbeat({ type: 'heartbeat', env, ts: new Date().toISOString(), userId: ctx.userId, route: ctx.route });
  // Intervalo contínuo
  const handle = setInterval(() => {
    const c = getContext();
    monitoringService.sendHeartbeat({ type: 'heartbeat', env, ts: new Date().toISOString(), userId: c.userId, route: c.route });
  }, intervalMs);
  return () => clearInterval(handle);
};

// Tipos e envio de métricas de performance
export type PerfSnapshot = {
  route?: string;
  userId?: string;
  ts: string;
  ttfb?: number; // Time to First Byte
  domContentLoaded?: number;
  load?: number;
  resourceCount?: number;
  encodedBodySize?: number;
  transferSize?: number;
  jsBytes?: number;
  cssBytes?: number;
  imgBytes?: number;
};

export async function reportPerformanceSnapshot(snapshot: PerfSnapshot) {
  try {
    if (USE_SUPABASE) {
      await supabase.from('audit_logs').insert({
        action: 'perf',
        user_id: snapshot.userId ?? null,
        notes: JSON.stringify(snapshot),
        created_at: snapshot.ts,
      });
    } else {
      auditService.log('perf', { userId: snapshot.userId, payload: snapshot });
    }
  } catch (e) {
    if (!(import.meta.env.VITE_SILENT_AUDIT === 'true' || import.meta.env.VITE_SILENT_AUDIT === '1')) {
      console.debug('Falha ao enviar métricas de performance (silenciado):', e);
    }
  }
}

export const collectAndReportInitialPerformance = (getContext: () => { userId?: string; route?: string }) => {
  // Aguardar finalização da navegação atual
  const report = () => {
    const ctx = getContext();
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const now = new Date().toISOString();
    const snapshot: PerfSnapshot = { ts: now, route: ctx.route, userId: ctx.userId };
    if (nav) {
      snapshot.ttfb = nav.responseStart; // tempo até primeiro byte
      snapshot.domContentLoaded = nav.domContentLoadedEventEnd - nav.startTime;
      snapshot.load = nav.loadEventEnd - nav.startTime;
      snapshot.encodedBodySize = (nav as any).encodedBodySize;
      snapshot.transferSize = (nav as any).transferSize;
    }
    snapshot.resourceCount = resources.length;
    snapshot.jsBytes = resources.filter(r => r.initiatorType === 'script').reduce((acc, r) => acc + (r.encodedBodySize || 0), 0);
    snapshot.cssBytes = resources.filter(r => r.initiatorType === 'css' || r.name.endsWith('.css')).reduce((acc, r) => acc + (r.encodedBodySize || 0), 0);
    snapshot.imgBytes = resources.filter(r => r.initiatorType === 'img' || /(png|jpg|jpeg|webp|gif)$/i.test(r.name)).reduce((acc, r) => acc + (r.encodedBodySize || 0), 0);
    reportPerformanceSnapshot(snapshot);
  };
  if (document.readyState === 'complete') {
    setTimeout(report, 0);
  } else {
    window.addEventListener('load', () => setTimeout(report, 0), { once: true });
  }
};