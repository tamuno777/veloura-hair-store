import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useCart } from '../../context/CartContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import { cn, formatPrice } from '../../lib/utils.ts';
import type { Product } from '../../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate } = useRouter();
  const { addItem, getVariantQuantity } = useCart();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  const sortedVariants = useMemo(
    () => [...product.variants].sort((a, b) => a.price - b.price),
    [product.variants]
  );

  const activeVariant = sortedVariants[selectedVariantIdx] || sortedVariants[0];
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1] || product.images[0];

  const totalStock = useMemo(
    () => sortedVariants.reduce((sum, v) => sum + v.stockCount, 0),
    [sortedVariants]
  );

  const inCartQty = activeVariant ? getVariantQuantity(activeVariant.id) : 0;
  const variantStock = activeVariant ? activeVariant.stockCount : 0;
  const isOutOfStock = variantStock <= 0;
  const isMaxedInBag = !isOutOfStock && inCartQty >= variantStock;

  const handleOpenProduct = () => {
    navigate(`/shop/${product.slug}`);
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeVariant || isOutOfStock || isMaxedInBag) return;
    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: primaryImage || '',
      length: activeVariant.length,
      laceType: activeVariant.laceType,
      density: activeVariant.density,
      unitPrice: activeVariant.price,
      quantity: 1,
      maxStock: activeVariant.stockCount,
    });
  };

  return (
    <article className="group flex flex-col">
      <div
        onClick={handleOpenProduct}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenProduct();
          }
        }}
        className="relative aspect-[4/3] w-full bg-[#F2ECE4] overflow-hidden cursor-pointer border border-[#E3D8CA]/70 transition-transform duration-300 group-hover:-translate-y-0.5"
      >
        <SafeImage
          src={primaryImage}
          alt={product.name}
          className={cn(
            'w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105',
            totalStock === 0 && 'opacity-70 grayscale-[20%]'
          )}
        />
        {secondaryImage && secondaryImage !== primaryImage && (
          <SafeImage
            src={secondaryImage}
            alt={`${product.name} texture detail`}
            className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-hover:scale-105"
          />
        )}

        {(isOutOfStock || totalStock === 0) && (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#1C1613]/90 text-[#FAF7F2] text-[11px] font-medium uppercase tracking-wider">
            Out of Stock
          </span>
        )}

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-100 sm:opacity-0 sm:translate-y-1 transition-all duration-200 sm:group-hover:opacity-100 sm:group-hover:translate-y-0">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!activeVariant || isOutOfStock || isMaxedInBag}
            className="px-4 py-2 bg-[#1C1613] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase hover:bg-[#A67C52] transition-colors disabled:bg-[#6E6259] disabled:cursor-not-allowed cursor-pointer"
          >
            {isOutOfStock
              ? 'Out of Stock'
              : isMaxedInBag
                ? 'Max in Bag'
                : `Add ${activeVariant.length}`}
          </button>
          <span className="w-8 h-8 bg-[#FAF7F2]/90 text-[#1C1613] inline-flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>

      <div className="pt-4 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#6E6259]">
            <span className="uppercase tracking-wider">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.texture}</span>
          </div>

          <h3 className="mt-1.5 font-display text-xl font-semibold text-[#1C1613] leading-snug">
            <a
              href={`/shop/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleOpenProduct();
              }}
              className="hover:text-[#A67C52] transition-colors"
            >
              {product.name}
            </a>
          </h3>
        </div>

        <div className="pt-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {sortedVariants.slice(0, 4).map((variant, idx) => (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedVariantIdx(idx)}
                className={cn(
                  'px-2 py-0.5 text-xs tabular-nums border transition-colors cursor-pointer',
                  selectedVariantIdx === idx
                    ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2]'
                    : 'border-[#E3D8CA] bg-transparent text-[#6E6259] hover:border-[#C59B6D] hover:text-[#1C1613]',
                  variant.stockCount === 0 && 'line-through opacity-55'
                )}
              >
                {variant.length}
              </button>
            ))}
          </div>

          <span className="text-[15px] font-semibold tabular-nums text-[#1C1613] shrink-0">
            {activeVariant ? formatPrice(activeVariant.price) : '—'}
          </span>
        </div>
      </div>
    </article>
  );
}
