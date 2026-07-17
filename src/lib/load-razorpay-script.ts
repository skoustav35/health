/**
 * Singleton loader for the Razorpay checkout.js SDK.
 * Prevents race conditions when multiple components try to load the script simultaneously.
 */

let _loadPromise: Promise<void> | null = null;

export function loadRazorpayScript(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();

  // If script already exists in DOM, resolve immediately
  if (document.getElementById('razorpay-checkout-script')) {
    return Promise.resolve();
  }

  // If a load is already in-flight, piggyback on it
  if (_loadPromise) return _loadPromise;

  _loadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      _loadPromise = null; // Allow retry on failure
      reject(new Error('Failed to load Razorpay checkout script'));
    };
    document.body.appendChild(script);
  });

  return _loadPromise;
}
