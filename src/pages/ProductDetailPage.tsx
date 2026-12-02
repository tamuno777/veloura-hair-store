import React, { useEffect, useMemo, useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { SafeImage } from '../components/storefront/SafeImage.tsx';
import { BRAND_CONFIG } from '../config/brand.ts';
import { useCart } from '../context/CartContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { cn, formatPrice } from '../lib/utils.ts';
import type { Product, ProductVariant } from '../types/store.ts';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { navigate } = useRouter();
  const { addItem, getVariantQuantity } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const [selectedLength, setSelectedLength] = useState<string>('');
  const [selectedLace, setSelectedLace] = useState<string>('');
  const [selectedDensity, setSelectedDensity] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Product not found.');
        return res.json();
      })
      .then((data: { product: Product }) => {
        if (!cancelled) {
          setProduct(data.product);
          const first = data.product.variants[0];
          if (first) {
            setSelectedLength(first.length);
            setSelectedLace(first.laceType);
            setSelectedDensity(first.density);
          }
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
  }, [slug]);

  const variants = product?.variants || [];

  const uniqueLengths = useMemo(
    () => Array.from(new Set(variants.map((v) => v.length))),
    [variants]
  );
  const uniqueLaces = useMemo(
    () => Array.from(new Set(variants.map((v) => v.laceType))),
    [variants]
  );
  const uniqueDensities = useMemo(
    () => Array.from(new Set(variants.map((v) => v.density))),
    [variants]
  );

  const activeVariant: ProductVariant | undefined = useMemo(() => {
    return (
      variants.find(
        (v) =>
          v.length === selectedLength &&
          v.laceType === selectedLace &&
          v.density === selectedDensity
      ) ||
      variants.find(
        (v) => v.length === selectedLength && v.laceType === selectedLace
      ) ||
      variants.find((v) => v.length === selectedLength) ||
      variants[0]
    );
  }, [variants, selectedLength, selectedLace, selectedDensity]);

  const inCartQty = activeVariant ? getVariantQuantity(activeVariant.id) : 0;
  const remainingAddable = activeVariant
    ? Math.max(0, activeVariant.stockCount - inCartQty)
    : 0;

  const handleSelectLength = (length: string) => {
    setSelectedLength(length);
    setQuantity(1);
    const matching = variants.find((v) => v.length === length);
    if (matching) {
      setSelectedLace(matching.laceType);
      setSelectedDensity(matching.density);
    }
  };

  const handleAddToBag = () => {
    if (!product || !activeVariant || remainingAddable <= 0) return;
    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: product.images[0] || '',
      length: activeVariant.length,
      laceType: activeVariant.laceType,
      density: activeVariant.density,
      unitPrice: activeVariant.price,
      quantity: Math.min(quantity, remainingAddable),
      maxStock: activeVariant.stockCount,
    });
    setQuantity(1);
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-6 sm:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#F2ECE4]" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-4 w-1/3 bg-[#F2ECE4]" />
            <div className="h-10 w-3/4 bg-[#F2ECE4]" />
            <div className="h-24 w-full bg-[#F2ECE4]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#1C1613]">
          Piece Not Found
        </h1>
        <p className="text-sm text-[#6E6259]">
          {error || 'This hair piece is no longer in our current archive.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#1C1613] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
        >
          Return to Collections
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 sm:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6E6259] hover:text-[#1C1613] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Collections</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div
            onClick={() => setZoomed((z) => !z)}
            role="button"
            tabIndex={0}
            aria-label="Toggle texture zoom"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setZoomed((z) => !z);
              }
            }}
            className="relative aspect-[4/3] bg-[#F2ECE4] border border-[#E3D8CA] overflow-hidden cursor-zoom-in"
          >
            <SafeImage
              src={product.images[activeImgIdx] || product.images[0]}
              alt={product.name}
              className={cn(
                'w-full h-full object-cover transition-transform duration-500 ease-out',
                zoomed ? 'scale-150 cursor-zoom-out' : 'hover:scale-105'
              )}
            />
            <span className="absolute bottom-3 right-3 px-3 py-1.5 bg-[#FAF7F2]/90 text-[#1C1613] text-xs inline-flex items-center gap-1.5 border border-[#E3D8CA]">
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{zoomed ? 'Reset Zoom' : 'Texture Close-Up'}</span>
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveImgIdx(idx);
                    setZoomed(false);
                  }}
                  className={cn(
                    'aspect-[4/3] bg-[#F2ECE4] overflow-hidden border transition-colors cursor-pointer',
                    activeImgIdx === idx
                      ? 'border-[#1C1613]'
                      : 'border-[#E3D8CA] opacity-75 hover:opacity-100'
                  )}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="pb-6 border-b border-[#E3D8CA]">
            <p className="text-xs uppercase tracking-[0.14em] text-[#A67C52]">
              {product.category} · {product.texture}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium text-[#1C1613] leading-tight">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-[#6E6259]">{product.subtitle}</p>

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <span className="text-2xl font-semibold tabular-nums text-[#1C1613]">
                {activeVariant ? formatPrice(activeVariant.price) : '—'}
              </span>
              {activeVariant && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-xs font-medium',
                    activeVariant.stockCount === 0
                      ? 'text-[#9E3B33]'
                      : activeVariant.stockCount <= 3
                        ? 'text-[#B87D3B]'
                        : 'text-[#3D6B52]'
                  )}
                >
                  {activeVariant.stockCount === 0 ? (
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">
                    {activeVariant.stockCount === 0
                      ? 'Out of Stock'
                      : activeVariant.stockCount <= 3
                        ? `Low Stock · Only ${activeVariant.stockCount} Left`
                        : `${activeVariant.stockCount} In Stock`}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Length Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#1C1613]">
                Select Length
              </span>
              <span className="text-[#6E6259] tabular-nums">{selectedLength}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {uniqueLengths.map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => handleSelectLength(len)}
                  className={cn(
                    'py-2.5 text-xs font-medium tabular-nums border transition-colors cursor-pointer',
                    selectedLength === len
                      ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2]'
                      : 'border-[#E3D8CA] bg-[#FAF7F2] text-[#1C1613] hover:border-[#C59B6D]'
                  )}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          {/* Lace Size Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#1C1613]">
                Lace Specification
              </span>
              <span className="text-[#6E6259]">{selectedLace}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {uniqueLaces.map((lace) => (
                <button
                  key={lace}
                  type="button"
                  onClick={() => setSelectedLace(lace)}
                  className={cn(
                    'px-4 py-2.5 text-xs font-medium border transition-colors cursor-pointer',
                    selectedLace === lace
                      ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2]'
                      : 'border-[#E3D8CA] bg-[#FAF7F2] text-[#1C1613] hover:border-[#C59B6D]'
                  )}
                >
                  {lace === 'Bundle Only' ? 'Bundle Only' : `Lace ${lace}`}
                </button>
              ))}
            </div>
          </div>

          {/* Density Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#1C1613]">
                Fullness Density
              </span>
              <span className="text-[#6E6259] tabular-nums">{selectedDensity}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {uniqueDensities.map((den) => (
                <button
                  key={den}
                  type="button"
                  onClick={() => setSelectedDensity(den)}
                  className={cn(
                    'px-4 py-2.5 text-xs font-medium tabular-nums border transition-colors cursor-pointer',
                    selectedDensity === den
                      ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2]'
                      : 'border-[#E3D8CA] bg-[#FAF7F2] text-[#1C1613] hover:border-[#C59B6D]'
                  )}
                >
                  {den}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-stretch gap-3">
            {activeVariant && activeVariant.stockCount > 0 && remainingAddable > 0 && (
              <div className="inline-flex items-center border border-[#E3D8CA] bg-[#FAF7F2]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-full inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F2ECE4] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums text-[#1C1613]">
                  {Math.min(quantity, remainingAddable)}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= remainingAddable}
                  onClick={() => setQuantity((q) => Math.min(remainingAddable, q + 1))}
                  className="w-11 h-full inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F2ECE4] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddToBag}
              disabled={!activeVariant || activeVariant.stockCount <= 0 || remainingAddable <= 0}
              className="flex-1 py-4 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#A67C52] transition-colors disabled:bg-[#6E6259] disabled:cursor-not-allowed cursor-pointer"
            >
              {!activeVariant || activeVariant.stockCount <= 0
                ? 'Out of Stock'
                : remainingAddable <= 0
                  ? 'Maximum Stock in Bag'
                  : `Add to Bag · ${formatPrice(activeVariant.price * Math.min(quantity, remainingAddable))}`}
            </button>
          </div>

          <p className="text-sm text-[#6E6259] leading-relaxed">{product.description}</p>

          <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#E3D8CA] text-xs text-[#6E6259]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#A67C52] shrink-0" aria-hidden="true" />
              <span>100% Cuticle-Aligned Donor Hair</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#A67C52] shrink-0" aria-hidden="true" />
              <span>
                Free Express above {formatPrice(BRAND_CONFIG.freeShippingThresholdCents)}
              </span>
            </div>
          </div>

          {/* Collapsible Accordions */}
          <Accordion.Root
            type="single"
            collapsible
            defaultValue="specs"
            className="divide-y divide-[#E3D8CA] border-b border-[#E3D8CA]"
          >
            <Accordion.Item value="specs">
              <Accordion.Header>
                <Accordion.Trigger className="w-full py-4 flex items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.12em] text-[#1C1613] group cursor-pointer">
                  <span>Hair Specifications</span>
                  <ChevronDown className="w-4 h-4 text-[#6E6259] transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="pb-4 text-sm text-[#6E6259] space-y-1.5">
                <p>Origin: {product.origin}</p>
                <p>Texture: {product.texture} (Steam-set, zero synthetic fibers)</p>
                <p>Color Compatibility: Lifts cleanly up to #27 honey blonde by a licensed colorist.</p>
              </Accordion.Content>
            </Accordion.Item>

            <Accordion.Item value="care">
              <Accordion.Header>
                <Accordion.Trigger className="w-full py-4 flex items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.12em] text-[#1C1613] group cursor-pointer">
                  <span>Care &amp; Longevity</span>
                  <ChevronDown className="w-4 h-4 text-[#6E6259] transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="pb-4 text-sm text-[#6E6259] space-y-1.5">
                <p>Cleanse bi-weekly using sulfate-free moisturizing shampoo and lukewarm water.</p>
                <p>Always apply heat protectant before flat-ironing up to 380°F and store inside your silk Veloura dust bag.</p>
              </Accordion.Content>
            </Accordion.Item>

            <Accordion.Item value="shipping">
              <Accordion.Header>
                <Accordion.Trigger className="w-full py-4 flex items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.12em] text-[#1C1613] group cursor-pointer">
                  <span>Shipping &amp; Dispatch Timeline</span>
                  <ChevronDown className="w-4 h-4 text-[#6E6259] transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="pb-4 text-sm text-[#6E6259] space-y-1.5">
                <p>Atelier quality inspection &amp; steam-styling completes within 24 hours of payment.</p>
                <p>Track all 6 fulfillment milestones live with instant Email status alerts and direct WhatsApp concierge updates.</p>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        </div>
      </div>
    </main>
  );
}
