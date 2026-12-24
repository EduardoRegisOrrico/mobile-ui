import { useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

const TITLE = 'mobile-ui: React Native components for Expo apps';
const ABOUT = 'Try each component in the browser and see it on iPhone and Android.';

export default function Html({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark light" />
        <title>{TITLE}</title>
        <meta name="description" content={ABOUT} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={ABOUT} />
        <link rel="canonical" href="https://mobileui.eduardoregis.tech/" />
        <link rel="preload" href="/mona-sans.woff2" as="font" type="font/woff2" crossOrigin="" />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
