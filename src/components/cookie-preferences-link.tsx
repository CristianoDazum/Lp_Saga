"use client";

import { useSyncExternalStore } from "react";
import {
  cookieNoticeSnapshot,
  openCookiePreferences,
  serverCookieNoticeSnapshot,
  subscribeCookieConsent,
} from "@/lib/cookie-consent";

export function CookiePreferencesLink() {
  const snapshot = useSyncExternalStore(
    subscribeCookieConsent,
    cookieNoticeSnapshot,
    serverCookieNoticeSnapshot,
  );

  return (
    <button
      type="button"
      className="cookie-preferences-link"
      aria-controls="cookie-notice"
      aria-expanded={snapshot !== "hidden" && snapshot !== "pending"}
      onClick={(event) => openCookiePreferences(event.currentTarget)}
    >
      Preferências de cookies
    </button>
  );
}
