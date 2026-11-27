"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { syncMetaPixelPageView } from "@/lib/meta-pixel";
import { subscribeCookieConsent } from "@/lib/cookie-consent";

export function MetaPixel() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const page = search ? `${pathname}?${search}` : pathname;

  useEffect(() => {
    syncMetaPixelPageView();
    return subscribeCookieConsent(syncMetaPixelPageView);
  }, [page]);

  return null;
}
