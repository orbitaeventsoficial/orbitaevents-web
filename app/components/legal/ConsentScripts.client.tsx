/* eslint-disable @next/next/no-before-interactive-script-outside-document -- consent-gated GTM noscript fallback must stay colocated with consent scripts */
'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { TawkToChat } from '@/components/chat/TawkToChat';

import { CONSENT_KEY as COOKIE_CONSENT_KEY } from '@/lib/analytics/publicEvents';

type ConsentState = {
  analytics: boolean;
  marketing: boolean;
};

const EMPTY_CONSENT: ConsentState = {
  analytics: false,
  marketing: false,
};

const readConsent = (): ConsentState => {
  if (typeof window === 'undefined') return EMPTY_CONSENT;

  try {
    const stored = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!stored) return EMPTY_CONSENT;

    const parsed = JSON.parse(stored) as { analytics?: boolean; marketing?: boolean };
    return {
      analytics: parsed.analytics === true,
      marketing: parsed.marketing === true,
    };
  } catch {
    return EMPTY_CONSENT;
  }
};

export default function ConsentScripts() {
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT);

  useEffect(() => {
    const update = () => setConsent(readConsent());

    update();
    window.addEventListener('storage', update);
    window.addEventListener('orbita-consent-update', update);

    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('orbita-consent-update', update);
    };
  }, []);

  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_ID;
  const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const tawkEnabled = process.env.NEXT_PUBLIC_TAWK_ENABLED === 'true';

  const allowGtm = Boolean(gtmId) && (consent.analytics || consent.marketing);
  const directGa = !gtmId && consent.analytics && gaId && /^G-[A-Z0-9]+$/.test(gaId) ? gaId : null;
  const allowGoogleAds = Boolean(googleAdsId) && consent.marketing;
  const allowTawk = tawkEnabled && consent.marketing;

  return (
    <>
      {directGa && (
        <>
          <Script id="ga-loader" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${directGa}`} />
          <Script id="ga-setup" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            window.gtag = window.gtag || function(){window.dataLayer.push(arguments)};
            window.gtag('js', new Date());
            window.gtag('config', '${directGa}');
          `}</Script>
        </>
      )}
      {allowGtm && (
        <>
          <Script
            id="gtm-head"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${gtmId}');
              `,
            }}
          />
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        </>
      )}

      {allowGoogleAds && (
        <Script
          id="google-ads-config"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window.gtag !== 'function') {
                window.dataLayer = window.dataLayer || [];
                window.gtag = function(){dataLayer.push(arguments)};
              }
              window.gtag('config', '${googleAdsId}');
            `,
          }}
        />
      )}

      <TawkToChat
        propertyId={process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID || ''}
        widgetId={process.env.NEXT_PUBLIC_TAWK_WIDGET_ID || 'default'}
        enabled={allowTawk}
        loadDelay={3000}
      />
    </>
  );
}
