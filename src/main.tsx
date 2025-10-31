import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ensureUTF8, fixPortugueseChars, sanitizeForDatabase } from './utils/supabaseTest';

// Debug: capture global errors to identify style injection source
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    const err = e as ErrorEvent;
    const msg = err.message || 'Unknown error';
    const stack = err.error && (err.error as any).stack;
    console.error('[GlobalError]', msg, stack ? `\n${stack}` : '');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const reason = (e as PromiseRejectionEvent).reason;
    console.error('[UnhandledRejection]', reason);
  });
  
  // Garantir codificação UTF-8 globalmente
  console.log('🔧 Configurando codificação UTF-8 global...');
  
  // Sobrescrever métodos globais para garantir UTF-8
  const originalFetch = window.fetch;
  window.fetch = async (input, init) => {
    const updatedInit = {
      ...init,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Accept-Charset': 'utf-8',
        ...init?.headers
      }
    };
    return originalFetch(input, updatedInit);
  };
  
  // Configurar localStorage para UTF-8
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = (key: string, value: string) => {
    const sanitizedValue = ensureUTF8(value);
    return originalSetItem.call(localStorage, key, sanitizedValue);
  };
  
  const originalGetItem = localStorage.getItem;
  localStorage.getItem = (key: string) => {
    const value = originalGetItem.call(localStorage, key);
    return value ? fixPortugueseChars(ensureUTF8(value)) : null;
  };
  
  console.log('✅ Codificação UTF-8 configurada globalmente');
}

import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
