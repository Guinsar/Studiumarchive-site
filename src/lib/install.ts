import { useSyncExternalStore } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let promptEvent: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const update = (event: InstallPromptEvent | null) => {
  promptEvent = event;
  listeners.forEach((listener) => listener());
};

// L'événement arrive très tôt : on l'écoute dès le chargement du module.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  update(event as InstallPromptEvent);
});
window.addEventListener('appinstalled', () => update(null));

const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** « prompt » : installation en un geste ; « ios » : à faire depuis le menu Partager ; null : indisponible. */
export const useInstall = () => {
  const event = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => promptEvent,
  );
  const mode: 'prompt' | 'ios' | null = isInstalled() ? null : event ? 'prompt' : isIos() ? 'ios' : null;
  const install = async () => {
    if (!event) return;
    await event.prompt();
    update(null);
  };
  return { mode, install };
};
