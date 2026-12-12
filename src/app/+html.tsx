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
        <style>{`
          @media (min-width: 561px) {
            body {
              display: grid;
              place-items: center;
              background: ${tokens.colors.background};
            }
            #root {
              box-sizing: border-box;
              width: 420px;
              max-width: 100%;
              height: min(864px, calc(100dvh - 32px));
              border: 8px solid ${tokens.colors.primary};
              border-radius: ${tokens.radius["2xl"]};
              overflow: hidden;
              box-shadow: 0 24px 60px ${tokens.colors.scrim};
            }
          }
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
