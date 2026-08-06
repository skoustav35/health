import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist } from "next/font/google";
import { headers, cookies } from "next/headers";
import { Analytics } from "@/components/layout/analytics";
import { Providers } from "@/components/providers";
import { DeviceProvider } from "@/hooks/use-device";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://mediscan.ai'),
  title: "MediScan AI — Clinical Decision Support",
  description:
    "AI-assisted clinical decision support workspace for structured review of vitals, medical imaging, clinic reports, and SOAP notes.",
  keywords: [
    "medical diagnostics",
    "AI healthcare",
    "MediScan AI",
    "clinical analysis",
    "prognostic assessment",
    "MediScan AI",
    "health app India",
    "AI doctor assistant",
    "clinical decision support",
    "Indian medical AI",
    "online diagnosis tool",
    "clinic management software",
    "AI SOAP notes",
    "medical report generator",
  ],
  authors: [{ name: "Koustav Sarkar" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MediScan",
  },
  openGraph: {
    title: "MediScan AI — Clinical Decision Support",
    description: "AI-assisted clinical decision support workspace for structured review of vitals, medical imaging, clinic reports, and SOAP notes.",
    url: "https://mediscan.ai",
    siteName: "MediScan AI",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "MediScan AI — Clinical Decision Support",
    description: "AI-assisted clinical decision support workspace for structured review of vitals, medical imaging, clinic reports, and SOAP notes.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0e1a",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const h = await headers();
  const c = await cookies();
  const fromHeader = h.get('x-device-type') as 'mobile' | 'desktop' | null;
  const fromCookie = c.get('ms_device')?.value as 'mobile' | 'desktop' | undefined;
  const initialDevice: 'mobile' | 'desktop' = fromCookie ?? fromHeader ?? 'desktop';

  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth" data-device={initialDevice}>
      <body className={`${geist.className} bg-transparent text-white antialiased`}>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <DeviceProvider initialDevice={initialDevice}>
          <Providers>
            {children}
          </Providers>
        </DeviceProvider>
        <Analytics />
        <Script id="sw-register" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js').then(
                  function(registration) {
                    console.log('Service Worker registration successful with scope: ', registration.scope);
                  },
                  function(err) {
                    console.log('Service Worker registration failed: ', err);
                  }
                );
              });
            }
          `}
        </Script>
        <Script id="json-ld" type="application/ld+json" strategy="afterInteractive">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'MediScan AI',
            description: 'AI-assisted clinical decision support workspace for structured review of vitals, medical imaging, clinic reports, and SOAP notes.',
            url: 'https://mediscan.ai',
            applicationCategory: 'HealthApplication',
            operatingSystem: 'Web',
            author: {
              '@type': 'Person',
              name: 'Koustav Sarkar',
            },
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'INR',
              description: '5 free diagnostic credits on signup',
            },
          })}
        </Script>
      </body>
    </html>
  );
}
