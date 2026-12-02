import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, PackageSearch } from 'lucide-react';
import { motion } from 'motion/react';
import { SafeImage } from '../components/storefront/SafeImage.tsx';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { BRAND_CONFIG } from '../config/brand.ts';
import { useRouter } from '../context/RouterContext.tsx';
import { cn } from '../lib/utils.ts';
import type { Product } from '../types/store.ts';

const HERO_IMAGE = '/src/assets/images/hero_veloura_editorial_1796220703659.jpg';

export function HomePage() {
  const { navigate } = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load collection.');
        return res.json();
      })
      .then((data: { products: Product[] }) => {
        if (!cancelled) {
          setProducts(data.products || []);
          setError(null);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayedProducts = useMemo(() => {
    if (activeCategory === 'All') return products.slice(0, 6);
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  return (
    <main>
      {/* 1. Editorial Full-Bleed Hero */}
      <section className="relative min-h-[78vh] lg:min-h-[84vh] flex items-end overflow-hidden bg-[#1C1613]">
        <motion.div
          initial={{ scale: 1.07 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          <SafeImage
            src={HERO_IMAGE}
            alt="Model wearing VELOURA HAIR raw bone straight virgin hair in warm golden studio light"
            className="w-full h-full object-cover object-top"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1C1613]/85 via-[#1C1613]/35 to-[#1C1613]/15"
          />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-8 pb-14 sm:pb-20 pt-28">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-xs tracking-[0.18em] uppercase text-[#C59B6D] mb-4">
              {BRAND_CONFIG.atelierLocation}
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-medium text-[#FAF7F2] leading-[1.06] tracking-tight">
              {BRAND_CONFIG.tagline}
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#F2ECE4]/90 leading-relaxed max-w-xl">
              {BRAND_CONFIG.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C59B6D] text-[#1C1613] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#FAF7F2] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Shop Collections</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/track')}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#FAF7F2]/45 bg-[#1C1613]/40 text-[#FAF7F2] text-xs font-medium tracking-[0.1em] uppercase hover:border-[#C59B6D] hover:text-[#C59B6D] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PackageSearch className="w-4 h-4" aria-hidden="true" />
                <span>Track Your Order</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Collections & Best Sellers */}
      <section
        id="collections"
        className="max-w-7xl mx-auto px-6 sm:px-8 py-20 sm:py-24"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E3D8CA]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-2">
              Curated Signatures
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1C1613]">
              Best Sellers &amp; Atelier Editions
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter collections"
            className="flex items-center gap-1.5 flex-wrap"
          >
            {['All', ...BRAND_CONFIG.categories].map((cat) => (
              <button
                key={cat}
                role="tab"
                aria-selected={activeCategory === cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  activeCategory === cat
                    ? 'bg-[#1C1613] text-[#FAF7F2]'
                    : 'bg-[#F2ECE4] text-[#6E6259] hover:text-[#1C1613]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] bg-[#F2ECE4]" />
                <div className="h-3 w-1/3 bg-[#F2ECE4]" />
                <div className="h-5 w-3/4 bg-[#F2ECE4]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 p-8 bg-[#F2ECE4] border border-[#E3D8CA] text-center">
            <p className="text-sm text-[#1C1613]">{error}</p>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-10 p-10 bg-[#F2ECE4] border border-[#E3D8CA] text-center space-y-3">
            <p className="font-display text-2xl text-[#1C1613]">
              No pieces currently in this category
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="px-5 py-2.5 bg-[#1C1613] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
            >
              View All Collections
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {displayedProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(index * 0.05, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-[#E3D8CA] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-[#6E6259]">
            Filter by length (14&quot;–32&quot;), Swiss HD lace size, and weft density in our full catalog.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613] hover:text-[#A67C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 3. The Veloura Promise & Client Voices */}
      <section
        id="promise"
        className="bg-[#F2ECE4] border-t border-[#E3D8CA] py-20 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-16">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-2">
              The Veloura Promise
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#1C1613] leading-tight">
              Crafted for multi-year wear, tracked at every mile.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-14 border-b border-[#E3D8CA]">
            {BRAND_CONFIG.promises.map((item) => (
              <div key={item.index} className="space-y-3">
                <p className="font-mono text-xs text-[#A67C52]">{item.index}.</p>
                <h3 className="font-display text-2xl font-medium text-[#1C1613]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#6E6259] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>

          {/* Client Voices adjacent to The Veloura Promise */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {BRAND_CONFIG.testimonials.map((t) => (
              <blockquote
                key={t.author}
                className="bg-[#FAF7F2] p-7 border border-[#E3D8CA] flex flex-col justify-between gap-6"
              >
                <p className="font-display text-xl italic text-[#1C1613] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="text-xs text-[#6E6259] space-y-1">
                  <p className="font-semibold text-[#1C1613]">{t.author}</p>
                  <p>
                    {t.location} · {t.item}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
