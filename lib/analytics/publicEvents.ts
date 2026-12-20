export const CONSENT_KEY = 'orbita_cookie_consent';

export function analyticsAllowed(): boolean {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}')?.analytics === true;
  } catch {
    return false;
  }
}

export function googleCommand(...args: [string, ...unknown[]]) {
  if (typeof window === 'undefined') return;
  window.dataLayer ??= [];
  window.gtag ??= function () {
    // Google distinguishes arguments objects from ordinary dataLayer arrays.
    // eslint-disable-next-line prefer-rest-params -- gtag requires an Arguments object, not a rest array.
    window.dataLayer?.push(arguments);
  };
  window.gtag(...args);
}

export function measure(name: string, fields: Record<string, number | string>) {
  if (!analyticsAllowed()) return;
  googleCommand('event', name, fields);
}
