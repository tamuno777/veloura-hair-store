import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand.ts';
import { useCart } from '../../context/CartContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import { cn } from '../../lib/utils.ts';

export function Navbar() {
  const { pathname, navigate } = useRouter();
  const { totalCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Shop', href: '/shop' },
    { label: 'Collections', href: '/#collections' },
    { label: 'Track Order', href: '/track' },
    { label: 'Our Promise', href: '/#promise' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E3D8CA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#1C1613] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C59B6D]"
        >
          {BRAND_CONFIG.name}
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E6259]"
        >
          {navLinks.map((link) => {
            const isActive =
              link.href === '/shop'
                ? pathname.startsWith('/shop')
                : link.href === '/track'
                  ? pathname.startsWith('/track')
                  : false;

            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className={cn(
                  'relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1613] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C59B6D]',
                  isActive ? 'text-[#1C1613]' : 'text-[#6E6259]'
                )}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C59B6D] transition-transform duration-200 origin-left',
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  )}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wider uppercase bg-[#1C1613] text-[#FAF7F2] hover:bg-[#A67C52] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B6D]"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">Bag ({totalCount})</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1C1613] hover:bg-[#F2ECE4] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E3D8CA] bg-[#FAF7F2] px-6 py-4 space-y-1">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className="block py-3 text-sm font-medium text-[#1C1613] border-b border-[#E3D8CA]/60 last:border-b-0"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
