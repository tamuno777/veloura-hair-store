import React from 'react';
import { useRouter } from '../context/RouterContext.tsx';

export function NotFoundPage() {
  const { navigate } = useRouter();

  return (
    <main className="max-w-xl mx-auto px-6 py-28 text-center space-y-6">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#A67C52]">
        404 · Not Found
      </p>
      <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1C1613]">
        This page could not be found
      </h1>
      <p className="text-sm text-[#6E6259] leading-relaxed">
        The requested address does not exist or is no longer available. Continue browsing our curated luxury hair collections or track an existing order.
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-7 py-3.5 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C52] transition-colors cursor-pointer"
        >
          Return Home
        </button>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3.5 border border-[#E3D8CA] bg-[#F2ECE4] text-[#1C1613] text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#C59B6D] transition-colors cursor-pointer"
        >
          Shop Collections
        </button>
      </div>
    </main>
  );
}
