import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/storefront/SafeImage.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { formatPrice } from '../lib/utils.ts';

export function CheckoutPage() {
  const { items, subtotalCents, shippingCents, totalCents, clearCart } = useCart();
  const { navigate, search } = useRouter();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [city, setCity] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [paystackConfigured, setPaystackConfigured] = useState(false);
  const [paystackTestMode, setPaystackTestMode] = useState(false);
  const [pendingPaystack, setPendingPaystack] = useState<{
    authorizationUrl: string;
    reference: string;
    trackingCode: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingCallback, setVerifyingCallback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/config/public')
      .then((res) => res.json())
      .then((cfg: { paystackConfigured: boolean; paystackTestMode?: boolean }) => {
        setPaystackConfigured(Boolean(cfg.paystackConfigured));
        setPaystackTestMode(Boolean(cfg.paystackTestMode));
      })
      .catch(() => {});
  }, []);

  // Handle Paystack redirect verification callback
  useEffect(() => {
    const params = new URLSearchParams(search);
    const shouldVerify = params.get('verify') === '1';
    const reference = params.get('reference') || params.get('trxref');
    if (shouldVerify && reference) {
      setVerifyingCallback(true);
      fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Payment verification failed.');
          clearCart();
          navigate(`/track/${encodeURIComponent(data.trackingCode)}`, { replace: true });
        })
        .catch((err: Error) => {
          setError(err.message);
          setVerifyingCallback(false);
        });
    }
  }, [search, clearCart, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          notifyWhatsapp,
          notifySms: false,
          shippingAddress,
          city,
          state: stateVal,
          deliveryNotes,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to process checkout.');
      }

      if (data.mode === 'paystack' && data.authorizationUrl) {
        setPendingPaystack({
          authorizationUrl: data.authorizationUrl,
          reference: data.reference,
          trackingCode: data.trackingCode,
        });
        return;
      }

      clearCart();
      navigate(`/track/${encodeURIComponent(data.trackingCode)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualVerify = async () => {
    if (!pendingPaystack) return;
    setVerifyingCallback(true);
    setError(null);
    try {
      const res = await fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: pendingPaystack.reference }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment not confirmed yet.');
      clearCart();
      navigate(`/track/${encodeURIComponent(data.trackingCode)}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
      setVerifyingCallback(false);
    }
  };

  if (verifyingCallback) {
    return (
      <main className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
        <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52]">
          Verifying Payment
        </p>
        <h1 className="font-display text-3xl text-[#1C1613]">
          Confirming your Paystack transaction...
        </h1>
        <p className="text-sm text-[#6E6259]">
          Generating your live tracking code and dispatching your order confirmation.
        </p>
      </main>
    );
  }

  if (pendingPaystack) {
    return (
      <main className="max-w-xl mx-auto px-6 py-20">
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-8 space-y-6 text-center">
          <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52]">
            {paystackTestMode ? 'Paystack Test Mode Ready' : 'Paystack Secure Payment'}
          </p>
          <h1 className="font-display text-3xl text-[#1C1613]">
            Complete Payment for Order{' '}
            <span className="font-mono text-2xl">{pendingPaystack.trackingCode}</span>
          </h1>
          <p className="text-sm text-[#6E6259] leading-relaxed">
            Open the Paystack checkout window below to authorize your payment, then click verify to unlock your live tracking timeline.
          </p>

          {error && (
            <div className="p-3.5 bg-[#FAF7F2] border border-[#B87D3B] text-xs text-[#1C1613]">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <a
              href={pendingPaystack.authorizationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-4 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C52] transition-colors"
            >
              Open Paystack Checkout
            </a>

            <button
              type="button"
              onClick={handleManualVerify}
              className="w-full py-3.5 px-6 border border-[#1C1613] bg-[#FAF7F2] text-[#1C1613] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#E3D8CA]/40 transition-colors cursor-pointer"
            >
              I Have Paid — Verify &amp; Track Order
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl text-[#1C1613]">Your bag is empty</h1>
        <p className="text-sm text-[#6E6259]">
          Select your preferred length and lace specification before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3.5 bg-[#1C1613] text-[#FAF7F2] text-xs font-medium uppercase tracking-widest hover:bg-[#A67C52] transition-colors cursor-pointer"
        >
          Shop Collections
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 sm:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-[#E3D8CA]">
        <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-2">
          Express Atelier Checkout
        </p>
        <h1 className="font-display text-4xl font-medium text-[#1C1613]">
          Delivery &amp; Notification Preferences
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      >
        {/* Left Column: Customer & Notification Form */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-medium text-[#1C1613]">
              01. Recipient Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Amara Okafor"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="amara@example.com"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  Phone Number (WhatsApp-Enabled)
                </label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+234 801 234 5678"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-5 pt-6 border-t border-[#E3D8CA]">
            <h2 className="font-display text-2xl font-medium text-[#1C1613]">
              02. Delivery Destination
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  State / Region
                </label>
                <input
                  required
                  type="text"
                  value={stateVal}
                  onChange={(e) => setStateVal(e.target.value)}
                  placeholder="Lagos State"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  City
                </label>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ikoyi, Lagos"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  Full Street Address
                </label>
                <input
                  required
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="14 Bourdillon Road, Apartment 4B"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                  Delivery Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Gate instructions or concierge preference"
                  className="w-full px-4 py-3 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-[#E3D8CA]">
            <h2 className="font-display text-2xl font-medium text-[#1C1613]">
              03. Automated Order Tracking Alerts
            </h2>
            <p className="text-sm text-[#6E6259]">
              Receive instant status updates with your rider name and live tracking link as your unit progresses through our 6-stage atelier pipeline.
            </p>

            <div className="space-y-3 bg-[#F2ECE4] p-5 border border-[#E3D8CA]">
              <label className="flex items-center gap-3 text-sm text-[#1C1613]">
                <input
                  type="checkbox"
                  checked
                  disabled
                  className="w-4 h-4 accent-[#1C1613]"
                />
                <span>
                  <strong>Email Updates</strong> (Always on — HTML receipt &amp; tracking timeline link)
                </span>
              </label>

              <label className="flex items-center gap-3 text-sm text-[#1C1613] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyWhatsapp}
                  onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                  className="w-4 h-4 accent-[#1C1613]"
                />
                <span>
                  <strong>WhatsApp Concierge Updates</strong> (Receive direct atelier dispatch &amp; rider handoff messages)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <aside className="lg:col-span-5 bg-[#F2ECE4] border border-[#E3D8CA] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-medium text-[#1C1613]">
            Order Summary
          </h2>

          <div className="space-y-4 divide-y divide-[#E3D8CA]">
            {items.map((item) => (
              <div key={item.variantId} className="pt-4 first:pt-0 flex gap-3.5">
                <div className="w-16 h-20 bg-[#FAF7F2] shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1C1613] truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#6E6259] mt-0.5">
                    {item.length} ·{' '}
                    {item.laceType === 'Bundle Only'
                      ? 'Bundle Only'
                      : `Lace ${item.laceType}`}{' '}
                    · {item.density} · Qty {item.quantity}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-[#1C1613] mt-1.5">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E3D8CA] space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-[#6E6259]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#1C1613]">
                {formatPrice(subtotalCents)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#6E6259]">
              <span>Express Logistics</span>
              <span className="tabular-nums text-[#1C1613]">
                {shippingCents === 0 ? 'Complimentary' : formatPrice(shippingCents)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E3D8CA] flex items-center justify-between">
              <span className="font-semibold text-[#1C1613]">Total Due</span>
              <span className="text-xl font-semibold tabular-nums text-[#1C1613]">
                {formatPrice(totalCents)}
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3.5 bg-[#FAF7F2] border border-[#B87D3B] text-xs text-[#1C1613]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C52] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {submitting
                ? 'Processing Order...'
                : paystackConfigured
                  ? `Pay ${formatPrice(totalCents)} with Paystack`
                  : `Complete Verified Order · ${formatPrice(totalCents)}`}
            </span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-[#6E6259]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#3D6B52]" aria-hidden="true" />
            <span>
              {paystackConfigured
                ? paystackTestMode
                  ? 'Paystack Test Mode · Instant Tracking Code'
                  : 'Encrypted Paystack Checkout · Instant Tracking Code'
                : 'Preview Sandbox Checkout · Generates Live Trackable Order'}
            </span>
          </p>
        </aside>
      </form>
    </main>
  );
}
