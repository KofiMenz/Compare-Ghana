export type PaymentProviderName = 'paystack' | 'hubtel';

export interface PaymentInitResult {
  reference: string;
  provider: PaymentProviderName;
  /** URL or token the client uses to present the payment UI. */
  checkoutUrl?: string;
  accessCode?: string;
}

export interface PaymentVerification {
  reference: string;
  status: 'success' | 'failed' | 'pending';
  amount?: number;
  currency?: string;
}

/**
 * Payment providers must never hold secret keys in the mobile app.
 * Transactions are initialised here for UX purposes, but the source of
 * truth is the backend: verify every payment server-side before fulfilment.
 */
export interface PaymentProvider {
  name: PaymentProviderName;
  initialize(amountGhs: number, email: string, metadata?: Record<string, string>): Promise<PaymentInitResult>;
  verify(reference: string): Promise<PaymentVerification>;
}

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? '';

async function backendPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!API_BASE) {
    throw new Error('EXPO_PUBLIC_API_BASE_URL is not configured.');
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Payment backend error: ${res.status}`);
  return res.json() as Promise<T>;
}

export function getPaymentProvider(name: PaymentProviderName): PaymentProvider {
  return name === 'paystack' ? paystackProvider : hubtelProvider;
}

const paystackProvider: PaymentProvider = {
  name: 'paystack',
  async initialize(amountGhs, email, metadata) {
    const data = await backendPost<{ reference: string; authorization_url: string }>(
      '/payments/paystack/initialize',
      { amountGhs, email, metadata },
    );
    return {
      reference: data.reference,
      provider: 'paystack',
      checkoutUrl: data.authorization_url,
    };
  },
  async verify(reference) {
    return backendPost<PaymentVerification>('/payments/paystack/verify', { reference });
  },
};

const hubtelProvider: PaymentProvider = {
  name: 'hubtel',
  async initialize(amountGhs, email, metadata) {
    const data = await backendPost<{ checkoutUrl: string; clientReference: string }>(
      '/payments/hubtel/initialize',
      { amountGhs, email, metadata },
    );
    return {
      reference: data.clientReference,
      provider: 'hubtel',
      checkoutUrl: data.checkoutUrl,
    };
  },
  async verify(reference) {
    return backendPost<PaymentVerification>('/payments/hubtel/verify', { reference });
  },
};

export const PAYMENT_PROVIDERS: { name: PaymentProviderName; label: string }[] = [
  { name: 'paystack', label: 'Paystack (Mobile Money & Cards)' },
  { name: 'hubtel', label: 'Hubtel (MTN, Vodafone, AirtelTigo)' },
];
