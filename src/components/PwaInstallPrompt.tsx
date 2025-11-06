import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const isIOS = () => {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
};

const isInstalled = () => {
  // iOS Safari: window.navigator.standalone; browsers: matchMedia
  // Note: Some browsers may not support these checks uniformly
  // This helps avoid showing the prompt when already installed
  const standaloneIOS = (window as any).navigator?.standalone === true;
  const displayModeStandalone = window.matchMedia('(display-mode: standalone)').matches;
  return standaloneIOS || displayModeStandalone;
};

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iosVisible, setIosVisible] = useState(false);

  useEffect(() => {
    // Do not show prompts if already installed
    if (isInstalled()) {
      setVisible(false);
      setIosVisible(false);
      return;
    }

    // iOS does not support beforeinstallprompt; show guidance banner
    if (isIOS()) {
      setIosVisible(true);
    }

    const handler = (e: Event) => {
      // Chrome/Edge on Android: intercept event and show custom UI
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler as EventListener);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler as EventListener);
    };
  }, []);

  const onInstallClick = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setVisible(false);
        setDeferredPrompt(null);
      } else {
        // User dismissed; keep banner for later or hide
        setVisible(false);
      }
    } catch (err) {
      // Fallback: hide banner
      setVisible(false);
    }
  };

  if (isInstalled()) return null;

  return (
    <>
      {/* Banner Android/Chrome */}
      {visible && (
        <div className="fixed bottom-20 left-0 right-0 z-50 px-4">
          <div className="mx-auto max-w-md bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#25d366] to-[#128c7e] flex items-center justify-center text-white font-bold">
              WP
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-900">Instale o app WhatsPix</p>
              <p className="text-xs text-gray-600">Acesse mais rápido pela tela inicial</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setVisible(false)}
                className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Talvez depois
              </button>
              <button
                onClick={onInstallClick}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#25d366] text-white hover:bg-[#128c7e]"
              >
                Instalar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner iOS Safari: instruções */}
      {iosVisible && (
        <div className="fixed bottom-20 left-0 right-0 z-50 px-4">
          <div className="mx-auto max-w-md bg-white border border-gray-200 rounded-xl shadow-lg p-3">
            <p className="text-sm font-semibold text-gray-900 mb-1">Instale no iPhone/iPad</p>
            <p className="text-xs text-gray-700">
              Abra no Safari, toque em <span className="font-semibold">Compartilhar</span> e selecione
              <span className="font-semibold"> Adicionar à Tela de Início</span>.
            </p>
            <div className="mt-2 flex justify-end">
              <button
                onClick={() => setIosVisible(false)}
                className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}