export const KITCHEN_NAME = 'Royal Kitchen';
export const KITCHEN_LOCATION = 'Dombivli West, Thane';
export const KITCHEN_WHATSAPP_NUMBER = '918450959864';
export const KITCHEN_DISPLAY_PHONE = '+91 84509 59864';

// Set your permanent UPI ID (e.g. 'royal kitchen@okicici') or QR image path (e.g. '/assets/gpay-qr.png') here
export const KITCHEN_DEFAULT_UPI_ID = '';
export const KITCHEN_DEFAULT_QR_IMAGE = '';

const STORAGE_KEY = 'royal_kitchen_payment_config_v1';

export interface KitchenPaymentConfig {
  upiId: string;
  qrImageDataUrl: string;
}

export function loadPaymentConfig(): KitchenPaymentConfig {
  const fallback: KitchenPaymentConfig = {
    upiId: KITCHEN_DEFAULT_UPI_ID,
    qrImageDataUrl: KITCHEN_DEFAULT_QR_IMAGE,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<KitchenPaymentConfig>;
    return {
      upiId: typeof parsed.upiId === 'string' && parsed.upiId.trim() ? parsed.upiId.trim() : fallback.upiId,
      qrImageDataUrl:
        typeof parsed.qrImageDataUrl === 'string' && parsed.qrImageDataUrl.trim()
          ? parsed.qrImageDataUrl
          : fallback.qrImageDataUrl,
    };
  } catch {
    return fallback;
  }
}

export function savePaymentConfig(config: KitchenPaymentConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('rk-payment-config-updated'));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${KITCHEN_WHATSAPP_NUMBER}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildUpiPayUrl(upiId: string, amount?: number, note?: string): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: KITCHEN_NAME,
    cu: 'INR',
  });
  if (typeof amount === 'number' && amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  if (note && note.trim()) {
    params.set('tn', note.trim());
  }
  return `upi://pay?${params.toString()}`;
}
