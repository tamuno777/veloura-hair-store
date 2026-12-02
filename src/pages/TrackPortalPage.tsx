import React, { useState } from 'react';
import { ArrowRight, PackageSearch } from 'lucide-react';
import { useRouter } from '../context/RouterContext.tsx';

export function TrackPortalPage() {
  const { navigate } = useRouter();
  const [trackingCode, setTrackingCode] = useState('');
  const [contact, setContact] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLookup = async (codeInput: string, contactInput: string) => {
    const cleanCode = codeInput.trim().toUpperCase();
    if (!cleanCode) {
      setError('Please enter your order tracking code (e.g., VLR-84920).');
      return;
    }

    setSearching(true);
    setError(null);

    try {
      const qs = contactInput.trim()
        ? `?contact=${encodeURIComponent(contactInput.trim())}`
        : '';
      const res = await fetch(`/api/orders/${encodeURIComponent(cleanCode)}${qs}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No order found matching those details.');
      }
      navigate(`/track/${encodeURIComponent(data.order.trackingCode)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to locate your order. Please verify your tracking code.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(trackingCode, contact);
  };

  return (
    <main className="max-w-3xl mx-auto px-6 sm:px-8 py-16 sm:py-24">
      <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-8 sm:p-12 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A67C52]">
            <PackageSearch className="w-4 h-4" aria-hidden="true" />
            <span>Live Atelier Tracking</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1C1613]">
            Track Your Order
          </h1>
          <p className="text-sm text-[#6E6259] leading-relaxed max-w-xl">
            Follow your unit from quality inspection and steam-styling through express rider handoff. No account required.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="tracking-code"
              className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5"
            >
              Order Tracking Code
            </label>
            <input
              id="tracking-code"
              required
              type="text"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="VLR-84920"
              className="w-full px-4 py-3.5 bg-[#FAF7F2] border border-[#E3D8CA] font-mono text-sm uppercase tracking-wider text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
            />
          </div>

          <div>
            <label
              htmlFor="tracking-contact"
              className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5"
            >
              Email Address or Phone Number
            </label>
            <input
              id="tracking-contact"
              required
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="amara.okafor@example.com or +2348012345678"
              className="w-full px-4 py-3.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
            />
          </div>

          {error && (
            <div className="p-3.5 bg-[#FAF7F2] border border-[#B87D3B] text-xs text-[#1C1613]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={searching}
            className="w-full py-4 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C52] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <span>{searching ? 'Locating Order...' : 'View Live Progress'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="pt-6 border-t border-[#E3D8CA] space-y-3">
          <p className="text-xs uppercase tracking-wider text-[#6E6259]">
            Sample Trackable Orders
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setTrackingCode('VLR-84920');
                setContact('amara.okafor@example.com');
                performLookup('VLR-84920', 'amara.okafor@example.com');
              }}
              className="px-4 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs text-[#1C1613] hover:border-[#C59B6D] transition-colors cursor-pointer"
            >
              <span className="font-mono font-medium">VLR-84920</span> · Dispatched (DHL)
            </button>

            <button
              type="button"
              onClick={() => {
                setTrackingCode('VLR-73104');
                setContact('camille.laurent@example.com');
                performLookup('VLR-73104', 'camille.laurent@example.com');
              }}
              className="px-4 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs text-[#1C1613] hover:border-[#C59B6D] transition-colors cursor-pointer"
            >
              <span className="font-mono font-medium">VLR-73104</span> · Quality Check &amp; Prep
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
