"use client";

export type MarketingConsent = "unknown" | "granted" | "denied";
export const COOKIE_CONSENT_KEY = "saga:cookie-consent:v1";

const listeners = new Set<() => void>();
let sessionConsent: MarketingConsent = "unknown";
let storageUnavailable = false;
let preferencesOpen = false;
let opener: HTMLElement | null = null;

export function readCookieConsent(): MarketingConsent {
  if (typeof window === "undefined") return "unknown";
  if (storageUnavailable) return sessionConsent;
  let value: string | null;
  try {
    value = window.localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch {
    return sessionConsent;
  }
  if (!value) return "unknown";
  try {
    const record: unknown = JSON.parse(value);
    if (typeof record !== "object" || record === null) return "unknown";
    const choice = record as { version?: unknown; marketing?: unknown };
    if (
      choice.version === 1 &&
      (choice.marketing === "granted" || choice.marketing === "denied")
    )
      return choice.marketing;
  } catch {
    return "unknown";
  }
  return "unknown";
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function saveCookieConsent(consent: MarketingConsent) {
  sessionConsent = consent;
  preferencesOpen = false;
  try {
    if (consent === "unknown") window.localStorage.removeItem(COOKIE_CONSENT_KEY);
    else
      window.localStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify({ version: 1, marketing: consent }),
      );
    storageUnavailable = false;
  } catch {
    // Se o navegador bloquear armazenamento, a escolha vale somente nesta visita.
    storageUnavailable = true;
  }
  notify();
}

function handleStorage(event: StorageEvent) {
  if (event.key !== COOKIE_CONSENT_KEY && event.key !== null) return;
  sessionConsent = "unknown";
  storageUnavailable = false;
  notify();
}

export function subscribeCookieConsent(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", handleStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorage);
  };
}

export function cookieNoticeSnapshot() {
  const consent = readCookieConsent();
  if (preferencesOpen) return `open:${consent}`;
  return consent === "unknown" ? "initial" : "hidden";
}

export function serverCookieNoticeSnapshot() {
  // Não mostrar um aviso incorreto enquanto a escolha salva ainda não foi lida.
  return "pending";
}

export function openCookiePreferences(target?: HTMLElement) {
  opener = target ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  preferencesOpen = true;
  notify();
}

export function returnCookieFocus() {
  const target = opener;
  opener = null;
  if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
}

export function dismissCookiePreferences() {
  if (readCookieConsent() === "unknown") return;
  preferencesOpen = false;
  notify();
  returnCookieFocus();
}
