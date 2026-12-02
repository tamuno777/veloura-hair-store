import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { BRAND_CONFIG } from '../config/brand.ts';
import { useRouter } from '../context/RouterContext.tsx';
import { cn, formatPrice } from '../lib/utils.ts';
import type { Product } from '../types/store.ts';

export function ShopPage() {
  const { search } = useRouter();
  const initialCategory = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('category') || 'All';
  }, [search]);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState(initialCategory);
  const [texture, setTexture] = useState('All');
  const [laceType, setLaceType] = useState('All');
  const [lengthFilter, setLengthFilter] = useState('All');
  const [maxPriceNaira, setMaxPriceNaira] = useState(1000000);
  const [sort, setSort] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (texture !== 'All') params.set('texture', texture);
    if (laceType !== 'All') params.set('laceType', laceType);
    if (lengthFilter !== 'All') params.set('length', lengthFilter);
    if (maxPriceNaira < 1000000) params.set('maxPrice', String(maxPriceNaira));
    params.set('sort', sort);

    fetch(`/api/products?${params.toString()}`)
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
  }, [category, texture, laceType, lengthFilter, maxPriceNaira, sort]);

  const resetFilters = () => {
    setCategory('All');
    setTexture('All');
    setLaceType('All');
    setLengthFilter('All');
    setMaxPriceNaira(1000000);
    setSort('featured');
  };

  const filterSidebar = (
    <div className="space-y-8">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613] mb-3">
          Category
        </h2>
        <div className="space-y-1.5">
          {['All', ...BRAND_CONFIG.categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                'block w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer',
                category === cat
                  ? 'bg-[#1C1613] text-[#FAF7F2] font-medium'
                  : 'text-[#6E6259] hover:bg-[#F2ECE4] hover:text-[#1C1613]'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613] mb-3">
          Texture
        </h2>
        <div className="space-y-1.5">
          {['All', ...BRAND_CONFIG.textures].map((tex) => (
            <button
              key={tex}
              type="button"
              onClick={() => setTexture(tex)}
              className={cn(
                'block w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer',
                texture === tex
                  ? 'bg-[#1C1613] text-[#FAF7F2] font-medium'
                  : 'text-[#6E6259] hover:bg-[#F2ECE4] hover:text-[#1C1613]'
              )}
            >
              {tex}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613] mb-3">
          Lace Type
        </h2>
        <div className="space-y-1.5">
          {['All', 'HD Lace', 'Transparent Lace', 'Bundle Only'].map((lt) => (
            <button
              key={lt}
              type="button"
              onClick={() => setLaceType(lt)}
              className={cn(
                'block w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer',
                laceType === lt
                  ? 'bg-[#1C1613] text-[#FAF7F2] font-medium'
                  : 'text-[#6E6259] hover:bg-[#F2ECE4] hover:text-[#1C1613]'
              )}
            >
              {lt}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613] mb-3">
          Length
        </h2>
        <div className="grid grid-cols-3 gap-1.5">
          {['All', '14"', '16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"', '32"'].map(
            (len) => (
              <button
                key={len}
                type="button"
                onClick={() => setLengthFilter(len)}
                className={cn(
                  'py-2 text-xs tabular-nums border transition-colors cursor-pointer',
                  lengthFilter === len
                    ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2]'
                    : 'border-[#E3D8CA] text-[#6E6259] hover:border-[#C59B6D]'
                )}
              >
                {len}
              </button>
            )
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C1613]">
            Max Price
          </h2>
          <span className="text-xs font-medium tabular-nums text-[#A67C52]">
            {maxPriceNaira >= 1000000 ? 'Any' : formatPrice(maxPriceNaira * 100)}
          </span>
        </div>
        <input
          type="range"
          min={150000}
          max={1000000}
          step={25000}
          value={maxPriceNaira}
          onChange={(e) => setMaxPriceNaira(Number(e.target.value))}
          aria-label="Maximum price filter"
          className="w-full accent-[#C59B6D] cursor-pointer"
        />
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 border border-[#E3D8CA] text-xs font-medium uppercase tracking-wider text-[#6E6259] hover:border-[#1C1613] hover:text-[#1C1613] transition-colors cursor-pointer"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-7xl mx-auto px-6 sm:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-[#E3D8CA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-2">
            Atelier Archive
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1C1613]">
            {category === 'All' ? 'All Hair Collections' : category}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 border border-[#E3D8CA] bg-[#F2ECE4] text-xs font-medium uppercase tracking-wider text-[#1C1613] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filters</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-[#6E6259]">
            <span className="hidden sm:inline">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-xs font-medium text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </label>
        </div>
      </div>

      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{filterSidebar}</aside>

        <div className="lg:col-span-9">
          <div className="mb-6 flex items-center justify-between text-xs text-[#6E6259]">
            <span className="tabular-nums">
              {loading ? 'Loading collection...' : `${products.length} pieces shown`}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-3 animate-pulse">
                  <div className="aspect-[4/3] bg-[#F2ECE4]" />
                  <div className="h-3 w-1/3 bg-[#F2ECE4]" />
                  <div className="h-5 w-3/4 bg-[#F2ECE4]" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-8 bg-[#F2ECE4] border border-[#E3D8CA] text-center">
              <p className="text-sm text-[#1C1613]">{error}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 bg-[#F2ECE4] border border-[#E3D8CA] text-center space-y-4">
              <p className="font-display text-2xl text-[#1C1613]">
                No matching hair pieces found
              </p>
              <p className="text-sm text-[#6E6259]">
                Try broadening your length, lace type, or price range filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#1C1613] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-[#1C1613]/45 flex justify-end">
          <div className="w-full max-w-xs bg-[#FAF7F2] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E3D8CA]">
              <span className="font-display text-2xl text-[#1C1613]">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 inline-flex items-center justify-center text-[#1C1613]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </main>
  );
}
