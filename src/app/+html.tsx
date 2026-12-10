import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

import tokens from "@/styles/tokens.json";

/**
 * Document shell of the static web export: markup only (R1). It makes the site
 * installable on Android and iPhone and adds no script nor service worker.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta name="theme-color" content={tokens.colors.primary} />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="DistriLux" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
