import React from 'react';
import { BRAND_CONFIG } from '../../config/brand.ts';
import { useRouter } from '../../context/RouterContext.tsx';

export function Footer() {
  const { navigate } = useRouter();

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="bg-[#1C1613] text-[#FAF7F2] border-t border-[#E3D8CA]/20">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-5 space-y-4">
          <p className="font-display text-2xl font-semibold tracking-[0.14em]">
            {BRAND_CONFIG.name}
          </p>
          <p className="text-sm text-[#F2ECE4]/75 leading-relaxed max-w-sm">
            {BRAND_CONFIG.subheadline}
          </p>
          <p className="text-xs text-[#C59B6D] tracking-wide">
            {BRAND_CONFIG.atelierLocation}
          </p>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-xs uppercase tracking-[0.14em] text-[#C59B6D]">
            Collections
          </p>
          <ul className="space-y-2.5 text-sm text-[#F2ECE4]/80">
            {BRAND_CONFIG.categories.map((cat) => (
              <li key={cat}>
                <a
                  href={`/shop?category=${encodeURIComponent(cat)}`}
                  onClick={(e) =>
                    go(e, `/shop?category=${encodeURIComponent(cat)}`)
                  }
                  className="hover:text-[#C59B6D] transition-colors"
                >
                  {cat}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.14em] text-[#C59B6D]">
            Client Concierge
          </p>
          <ul className="space-y-2.5 text-sm text-[#F2ECE4]/80">
            <li>
              <a
                href="/track"
                onClick={(e) => go(e, '/track')}
                className="hover:text-[#C59B6D] transition-colors"
              >
                Track Your Order
              </a>
            </li>
            <li>
              <a
                href="/shop"
                onClick={(e) => go(e, '/shop')}
                className="hover:text-[#C59B6D] transition-colors"
              >
                Browse Full Catalog
              </a>
            </li>
            <li className="pt-2 text-xs text-[#F2ECE4]/60">
              {BRAND_CONFIG.supportEmail} · WhatsApp {BRAND_CONFIG.supportWhatsapp}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#FAF7F2]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F2ECE4]/60">
          <span>
            © {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.
          </span>
          <span>100% Unprocessed Raw &amp; Virgin Hair Atelier</span>
        </div>
      </div>
    </footer>
  );
}
