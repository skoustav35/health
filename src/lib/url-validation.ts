/**
 * Client-side URL validation to prevent open redirect attacks.
 * Only allows redirects to the same app origin or trusted domains.
 */
export function isSafeRedirectUrl(url: string): boolean {
  try {
    // Allow relative paths (same-origin)
    if (url.startsWith('/') && !url.startsWith('//')) {
      return true;
    }

    const parsed = new URL(url, window.location.origin);

    // Allow same-origin redirects
    if (parsed.origin === window.location.origin) {
      return true;
    }

    // Allow known trusted payment provider domains
    const TRUSTED_DOMAINS = [
      'checkout.stripe.com',
      'js.stripe.com',
      'razorpay.com',
      'api.razorpay.com',
    ];

    return TRUSTED_DOMAINS.some(
      (domain) => parsed.hostname === domain || parsed.hostname.endsWith('.' + domain)
    );
  } catch {
    return false;
  }
}

/**
 * Safe redirect that validates the URL before navigating.
 * Falls back to the current page if the URL is not safe.
 */
export function safeRedirect(url: string, fallback: string = '/dashboard'): void {
  if (isSafeRedirectUrl(url)) {
    window.location.assign(url);
  } else {
    console.warn('[MediScan] Blocked unsafe redirect to:', url);
    window.location.assign(fallback);
  }
}
