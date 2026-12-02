import React, { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Link2,
  Minus,
  Package,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand.ts';
import { optimizeImageFile } from '../../lib/image-optimizer.ts';
import { cn, formatPrice } from '../../lib/utils.ts';
import type { Product, ProductVariant } from '../../types/store.ts';
import { SafeImage } from '../storefront/SafeImage.tsx';

const GALLERY_PRESETS = [
  {
    label: 'Bone Straight Bundles',
    url: '/src/assets/images/product_bone_straight_1796220703838.jpg',
  },
  {
    label: 'Body Wave Editorial',
    url: '/src/assets/images/product_body_wave_1796220704354.jpg',
  },
  {
    label: 'Deep Curly Bundles',
    url: '/src/assets/images/product_deep_curly_1796220705457.jpg',
  },
  {
    label: 'HD Lace Frontal Macro',
    url: '/src/assets/images/product_hd_lace_frontal_1796220705571.jpg',
  },
  {
    label: 'Custom Luxury Wig',
    url: '/src/assets/images/product_custom_luxury_wig_1796220706925.jpg',
  },
  {
    label: 'Hero Editorial Portrait',
    url: '/src/assets/images/hero_veloura_editorial_1796220703659.jpg',
  },
];

type StockFilter = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

interface VariantDraft {
  length: string;
  laceType: string;
  density: string;
  priceNaira: string;
  stockCount: string;
}

interface ProductManagerProps {
  products: Product[];
  getToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

function getStockStatus(stockCount: number): {
  label: string;
  tone: 'in' | 'low' | 'out';
} {
  if (stockCount <= 0) {
    return { label: 'Out of Stock', tone: 'out' };
  }
  if (stockCount <= 3) {
    return { label: 'Low Stock', tone: 'low' };
  }
  return { label: 'In Stock', tone: 'in' };
}

function StockBadge({ stockCount }: { stockCount: number }) {
  const status = getStockStatus(stockCount);
  if (status.tone === 'out') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border border-[#9E3B33]/35 bg-[#FAF7F2] text-[#9E3B33] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Out of Stock</span>
      </span>
    );
  }
  if (status.tone === 'low') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border border-[#B87D3B]/45 bg-[#FAF7F2] text-[#B87D3B] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Low Stock · {stockCount}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border border-[#3D6B52]/35 bg-[#FAF7F2] text-[#3D6B52] whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>In Stock · {stockCount}</span>
    </span>
  );
}

export function ProductManager({
  products,
  getToken,
  onRefresh,
}: ProductManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<number, number>
  >({});
  const [draftStockByVariant, setDraftStockByVariant] = useState<Record<number, string>>(
    {}
  );
  const [savingVariantId, setSavingVariantId] = useState<number | null>(null);
  const [savedVariantId, setSavedVariantId] = useState<number | null>(null);
  const [stockError, setStockError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(BRAND_CONFIG.categories[0]);
  const [texture, setTexture] = useState<string>(BRAND_CONFIG.textures[0]);
  const [origin, setOrigin] = useState('100% Unprocessed Raw Virgin Donor Hair');
  const [images, setImages] = useState<string[]>([GALLERY_PRESETS[0].url]);
  const [urlInput, setUrlInput] = useState('');
  const [optimizingImages, setOptimizingImages] = useState(false);
  const [imageNotice, setImageNotice] = useState<string | null>(null);
  const [featured, setFeatured] = useState(true);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      length: '18"',
      laceType: '5x5',
      density: '180%',
      priceNaira: '245000',
      stockCount: '10',
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (q) {
        const matchesText =
          product.name.toLowerCase().includes(q) ||
          product.subtitle.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          product.texture.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (stockFilter === 'OUT_OF_STOCK') {
        return product.variants.some((v) => v.stockCount === 0);
      }
      if (stockFilter === 'LOW_STOCK') {
        return product.variants.some((v) => v.stockCount > 0 && v.stockCount <= 3);
      }
      if (stockFilter === 'IN_STOCK') {
        return product.variants.some((v) => v.stockCount > 3);
      }
      return true;
    });
  }, [products, searchQuery, stockFilter]);

  const getActiveVariant = (product: Product): ProductVariant | undefined => {
    const chosenId = selectedVariantByProduct[product.id];
    if (chosenId) {
      const found = product.variants.find((v) => v.id === chosenId);
      if (found) return found;
    }
    if (stockFilter === 'OUT_OF_STOCK') {
      const oos = product.variants.find((v) => v.stockCount === 0);
      if (oos) return oos;
    }
    if (stockFilter === 'LOW_STOCK') {
      const low = product.variants.find((v) => v.stockCount > 0 && v.stockCount <= 3);
      if (low) return low;
    }
    return product.variants[0];
  };

  const getDraftStock = (variant: ProductVariant): number => {
    const raw = draftStockByVariant[variant.id];
    if (raw === undefined) return variant.stockCount;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  };

  const setDraftStock = (variantId: number, value: number) => {
    const clamped = Math.max(0, Math.min(10000, Math.floor(value)));
    setDraftStockByVariant((prev) => ({
      ...prev,
      [variantId]: String(clamped),
    }));
  };

  const handleSaveVariantStock = async (variant: ProductVariant) => {
    const nextStock = getDraftStock(variant);
    setSavingVariantId(variant.id);
    setStockError(null);

    try {
      const token = await getToken();
      if (!token) throw new Error('Admin session expired. Please sign in again.');

      const res = await fetch(`/api/odd/variants/${variant.id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stockCount: nextStock }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save stock level.');
      }

      setDraftStockByVariant((prev) => {
        const copy = { ...prev };
        delete copy[variant.id];
        return copy;
      });
      setSavedVariantId(variant.id);
      setTimeout(() => {
        setSavedVariantId((curr) => (curr === variant.id ? null : curr));
      }, 2200);
      await onRefresh();
    } catch (err) {
      setStockError(err instanceof Error ? err.message : 'Unable to update stock.');
    } finally {
      setSavingVariantId(null);
    }
  };

  const openCreate = () => {
    setEditingProduct(null);
    setIsCreating(true);
    setName('');
    setSubtitle('');
    setDescription('');
    setCategory(BRAND_CONFIG.categories[0]);
    setTexture(BRAND_CONFIG.textures[0]);
    setOrigin('100% Unprocessed Raw Virgin Donor Hair');
    setImages([GALLERY_PRESETS[0].url]);
    setUrlInput('');
    setImageNotice(null);
    setFeatured(true);
    setVariants([
      {
        length: '18"',
        laceType: '5x5',
        density: '180%',
        priceNaira: '245000',
        stockCount: '10',
      },
      {
        length: '24"',
        laceType: '13x6',
        density: '200%',
        priceNaira: '385000',
        stockCount: '8',
      },
    ]);
    setError(null);
    setConfirmDeleteId(null);
  };

  const openEdit = (p: Product) => {
    setIsCreating(false);
    setEditingProduct(p);
    setName(p.name);
    setSubtitle(p.subtitle);
    setDescription(p.description);
    setCategory(p.category);
    setTexture(p.texture);
    setOrigin(p.origin);
    setImages(p.images.length > 0 ? [...p.images] : [GALLERY_PRESETS[0].url]);
    setUrlInput('');
    setImageNotice(null);
    setFeatured(p.featured);
    setVariants(
      p.variants.map((v) => ({
        length: v.length,
        laceType: v.laceType,
        density: v.density,
        priceNaira: String(Math.round(v.price / 100)),
        stockCount: String(v.stockCount),
      }))
    );
    setError(null);
    setConfirmDeleteId(null);
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditingProduct(null);
    setConfirmDeleteId(null);
  };

  const handleGalleryFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = '';

    setOptimizingImages(true);
    setError(null);
    setImageNotice(null);

    try {
      const remainingSlots = Math.max(0, 8 - images.length);
      if (remainingSlots === 0) {
        setError('Maximum of 8 product images allowed per item.');
        return;
      }

      const filesToProcess = files.slice(0, remainingSlots);
      const optimized = await Promise.all(
        filesToProcess.map((file) => optimizeImageFile(file))
      );

      setImages((prev) => [...prev, ...optimized.map((item) => item.dataUrl)]);
      const totalKb = Math.round(
        optimized.reduce((sum, item) => sum + item.sizeBytes, 0) / 1024
      );
      setImageNotice(
        `Added ${optimized.length} optimized image${optimized.length > 1 ? 's' : ''} (${totalKb} KB total).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to process selected image.'
      );
    } finally {
      setOptimizingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= 8) {
      setError('Maximum of 8 product images allowed.');
      return;
    }
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://') && !trimmed.startsWith('/src/assets/')) {
      setError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    setError(null);
    setImages((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setUrlInput('');
  };

  const handleAddPresetImage = (presetUrl: string) => {
    if (!presetUrl) return;
    if (images.length >= 8) {
      setError('Maximum of 8 product images allowed.');
      return;
    }
    setImages((prev) => (prev.includes(presetUrl) ? prev : [...prev, presetUrl]));
  };

  const handleSetCoverImage = (idx: number) => {
    setImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const picked = prev[idx];
      return [picked, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        length: '22"',
        laceType: '13x4',
        density: '200%',
        priceNaira: '320000',
        stockCount: '10',
      },
    ]);
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVariantRow = (idx: number, field: keyof VariantDraft, val: string) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      setError('Please upload or add at least one product image.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const token = await getToken();
      if (!token) throw new Error('Admin session expired.');

      const payload = {
        name,
        subtitle,
        description,
        category,
        texture,
        origin,
        images,
        featured,
        variants: variants.map((v) => ({
          length: v.length,
          laceType: v.laceType,
          density: v.density,
          price: Math.max(100, Math.round(Number(v.priceNaira) * 100)),
          stockCount: Math.max(0, Math.round(Number(v.stockCount))),
        })),
      };

      const url = editingProduct
        ? `/api/odd/products/${editingProduct.id}`
        : '/api/odd/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product.');

      await onRefresh();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setStockError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Admin session expired.');
      const res = await fetch(`/api/odd/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete product.');
      }
      setConfirmDeleteId(null);
      if (editingProduct?.id === id) {
        closeModal();
      }
      await onRefresh();
    } catch (err) {
      setStockError(err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeletingId(null);
    }
  };

  const modalOpen = isCreating || Boolean(editingProduct);

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-medium text-[#1C1613]">
            Products &amp; Live Inventory
          </h2>
          <p className="text-xs text-[#6E6259] mt-0.5">
            Adjust stock counts in one tap, upload compressed photos from your phone, and manage NGN pricing tiers.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider hover:bg-[#A67C52] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search & Stock Status Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#F2ECE4] border border-[#E3D8CA] p-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#6E6259] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product name, category, or texture..."
            aria-label="Search inventory products"
            className="w-full pl-10 pr-4 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] placeholder:text-[#6E6259]/70 focus:outline-none focus:border-[#C59B6D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL' as const, label: 'All Pieces' },
            { key: 'IN_STOCK' as const, label: 'In Stock' },
            { key: 'LOW_STOCK' as const, label: 'Low Stock (<=3)' },
            { key: 'OUT_OF_STOCK' as const, label: 'Out of Stock' },
          ].map((filterItem) => (
            <button
              key={filterItem.key}
              type="button"
              onClick={() => setStockFilter(filterItem.key)}
              className={cn(
                'px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border',
                stockFilter === filterItem.key
                  ? 'bg-[#1C1613] text-[#FAF7F2] border-[#1C1613]'
                  : 'bg-[#FAF7F2] text-[#6E6259] border-[#E3D8CA] hover:text-[#1C1613]'
              )}
            >
              {filterItem.label}
            </button>
          ))}
        </div>
      </div>

      {stockError && (
        <div className="p-3.5 bg-[#FAF7F2] border border-[#9E3B33] text-xs text-[#9E3B33] flex items-center justify-between gap-3">
          <span>{stockError}</span>
          <button
            type="button"
            onClick={() => setStockError(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Inventory Cards / List */}
      {filteredProducts.length === 0 ? (
        <div className="p-12 border border-[#E3D8CA] bg-[#FAF7F2] text-center space-y-3">
          <Package className="w-7 h-7 mx-auto text-[#6E6259]/60" aria-hidden="true" />
          <p className="font-display text-2xl text-[#1C1613]">
            No matching products found
          </p>
          <p className="text-xs text-[#6E6259]">
            Adjust your search query or stock filter, or add a new luxury hair piece.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const activeVariant = getActiveVariant(product);
            const prices = product.variants.map((v) => v.price);
            const minP = prices.length ? Math.min(...prices) : 0;
            const maxP = prices.length ? Math.max(...prices) : 0;
            const totalStock = product.variants.reduce((sum, v) => sum + v.stockCount, 0);

            const draftStock = activeVariant ? getDraftStock(activeVariant) : 0;
            const hasPendingStockChange =
              activeVariant !== undefined && draftStock !== activeVariant.stockCount;
            const isSavingThis = activeVariant?.id === savingVariantId;
            const isSavedThis = activeVariant?.id === savedVariantId;

            return (
              <div
                key={product.id}
                className="border border-[#E3D8CA] bg-[#FAF7F2] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                {/* Left: Thumbnail & Metadata */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="w-20 h-24 bg-[#F2ECE4] shrink-0 overflow-hidden border border-[#E3D8CA]">
                    <SafeImage
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-medium text-[#1C1613] leading-tight">
                        {product.name}
                      </h3>
                      {product.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase tracking-wider bg-[#F2ECE4] border border-[#E3D8CA] text-[#A67C52]">
                          <Star className="w-3 h-3" aria-hidden="true" />
                          Featured
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#6E6259]">
                      {product.category} · {product.texture} ·{' '}
                      <span className="tabular-nums font-medium text-[#1C1613]">
                        {activeVariant
                          ? formatPrice(activeVariant.price)
                          : minP === maxP
                            ? formatPrice(minP)
                            : `${formatPrice(minP)} – ${formatPrice(maxP)}`}
                      </span>
                      {product.variants.length > 1 && (
                        <span className="text-[#6E6259]">
                          {' '}
                          (Range: {formatPrice(minP)} – {formatPrice(maxP)})
                        </span>
                      )}
                    </p>

                    {/* Clickable Length Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {product.variants.map((v) => {
                        const isSelected = activeVariant?.id === v.id;
                        const variantOOS = v.stockCount <= 0;
                        const variantLow = v.stockCount > 0 && v.stockCount <= 3;

                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setSelectedVariantByProduct((prev) => ({
                                ...prev,
                                [product.id]: v.id,
                              }))
                            }
                            className={cn(
                              'px-2.5 py-1 text-[11px] tabular-nums border transition-colors cursor-pointer',
                              isSelected
                                ? 'bg-[#1C1613] text-[#FAF7F2] border-[#1C1613]'
                                : variantOOS
                                  ? 'bg-[#FAF7F2] text-[#9E3B33] border-[#9E3B33]/35 line-through'
                                  : variantLow
                                    ? 'bg-[#FAF7F2] text-[#B87D3B] border-[#B87D3B]/45'
                                    : 'bg-[#F2ECE4] text-[#1C1613] border-[#E3D8CA] hover:border-[#C59B6D]'
                            )}
                          >
                            {v.length} ({v.stockCount})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Live Status, Quick Stock Stepper & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E3D8CA]">
                  {activeVariant && (
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="space-y-1">
                        <StockBadge stockCount={activeVariant.stockCount} />
                        <p className="text-[11px] text-[#6E6259] tabular-nums">
                          {activeVariant.length} · Total {totalStock} units
                        </p>
                      </div>

                      {/* Quick Stock - / Input / + / Save */}
                      <div className="flex items-center">
                        <button
                          type="button"
                          aria-label={`Decrease stock for ${product.name} ${activeVariant.length}`}
                          onClick={() => setDraftStock(activeVariant.id, draftStock - 1)}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center border border-[#E3D8CA] bg-[#F2ECE4] text-[#1C1613] hover:border-[#C59B6D] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={10000}
                          aria-label={`Stock quantity for ${product.name} ${activeVariant.length}`}
                          value={draftStock}
                          onChange={(e) =>
                            setDraftStock(activeVariant.id, Number(e.target.value || 0))
                          }
                          className="w-14 h-[40px] border-y border-[#E3D8CA] bg-[#FAF7F2] text-center text-sm font-semibold tabular-nums text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                        />
                        <button
                          type="button"
                          aria-label={`Increase stock for ${product.name} ${activeVariant.length}`}
                          onClick={() => setDraftStock(activeVariant.id, draftStock + 1)}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center border border-[#E3D8CA] bg-[#F2ECE4] text-[#1C1613] hover:border-[#C59B6D] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isSavingThis || !hasPendingStockChange}
                          onClick={() => handleSaveVariantStock(activeVariant)}
                          className={cn(
                            'ml-2 min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer',
                            isSavedThis
                              ? 'bg-[#3D6B52] text-[#FAF7F2] border-[#3D6B52]'
                              : hasPendingStockChange
                                ? 'bg-[#1C1613] text-[#FAF7F2] border-[#1C1613] hover:bg-[#A67C52]'
                                : 'bg-[#F2ECE4] text-[#6E6259] border-[#E3D8CA] opacity-60 cursor-default'
                          )}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isSavingThis ? '...' : isSavedThis ? 'Saved' : 'Save'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Edit & Delete Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 border border-[#E3D8CA] bg-[#FAF7F2] text-xs font-medium text-[#1C1613] hover:border-[#C59B6D] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === product.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === product.id}
                          onClick={() => handleDelete(product.id)}
                          className="min-h-[40px] px-3 bg-[#9E3B33] text-[#FAF7F2] text-xs font-medium cursor-pointer"
                        >
                          {deletingId === product.id ? 'Removing...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-2.5 border border-[#E3D8CA] text-xs text-[#6E6259] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.id)}
                        aria-label={`Delete ${product.name}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center border border-[#E3D8CA] text-[#6E6259] hover:text-[#9E3B33] hover:border-[#9E3B33] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Dialog.Root open={modalOpen} onOpenChange={(open) => !open && closeModal()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#1C1613]/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed inset-2 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-auto sm:w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-[#FAF7F2] border border-[#E3D8CA] p-5 sm:p-8 shadow-2xl focus:outline-none">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E3D8CA]">
              <Dialog.Title className="font-display text-2xl sm:text-3xl font-medium text-[#1C1613]">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add Luxury Hair Piece'}
              </Dialog.Title>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close product modal"
                className="w-10 h-10 inline-flex items-center justify-center text-[#6E6259] hover:text-[#1C1613] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Product Name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Obsidian Raw Bone Straight Bundles"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Subtitle
                  </label>
                  <input
                    required
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Single-donor silk straight unit on Swiss HD lace"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  >
                    {BRAND_CONFIG.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Texture
                  </label>
                  <select
                    value={texture}
                    onChange={(e) => setTexture(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  >
                    {BRAND_CONFIG.textures.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Hair Origin &amp; Grade
                  </label>
                  <input
                    required
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1.5">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe cuticle alignment, lace melt quality, luster, and longevity..."
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2.5 text-sm text-[#1C1613] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="w-4 h-4 accent-[#1C1613]"
                    />
                    <span>Feature this piece in Homepage Signature Pieces</span>
                  </label>
                </div>
              </div>

              {/* Mobile Phone Gallery Image Picker & Previews */}
              <div className="space-y-4 pt-4 border-t border-[#E3D8CA]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#1C1613]">
                      Product Gallery ({images.length}/8)
                    </span>
                    <span className="text-[11px] text-[#6E6259]">
                      Photos from your phone are automatically resized to 900px &amp; compressed at zero storage cost.
                    </span>
                  </div>
                </div>

                {/* Touch-friendly Phone Gallery / Camera Picker */}
                <label className="flex flex-col items-center justify-center gap-2 px-4 py-6 border border-dashed border-[#C59B6D] bg-[#F2ECE4]/70 hover:bg-[#F2ECE4] transition-colors text-center cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={optimizingImages || images.length >= 8}
                    onChange={handleGalleryFilesSelected}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-2 text-[#1C1613]">
                    <Camera className="w-5 h-5 text-[#A67C52]" aria-hidden="true" />
                    <span className="text-sm font-medium">
                      {optimizingImages
                        ? 'Optimizing & compressing photos...'
                        : 'Select Images from Phone / Device'}
                    </span>
                  </div>
                  <span className="text-xs text-[#6E6259]">
                    Tap to open Photo Library or Camera · WebP/JPEG auto-compression
                  </span>
                </label>

                {imageNotice && (
                  <p className="text-xs text-[#3D6B52]">{imageNotice}</p>
                )}

                {/* Paste Image URL or Studio Preset fallback */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Link2
                        className="w-3.5 h-3.5 text-[#6E6259] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="Paste image URL (https://...)"
                        className="w-full pl-8 pr-3 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3 py-2 border border-[#E3D8CA] bg-[#F2ECE4] text-xs font-medium text-[#1C1613] hover:border-[#C59B6D] cursor-pointer whitespace-nowrap"
                    >
                      Add URL
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <ImagePlus className="w-4 h-4 text-[#6E6259] shrink-0" aria-hidden="true" />
                    <select
                      value=""
                      onChange={(e) => handleAddPresetImage(e.target.value)}
                      aria-label="Add studio preset image"
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                    >
                      <option value="">Or add Veloura studio preset...</option>
                      {GALLERY_PRESETS.map((g) => (
                        <option key={g.url} value={g.url}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Image Previews */}
                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((imgSrc, idx) => (
                      <div
                        key={`${idx}-${imgSrc.slice(0, 32)}`}
                        className="relative border border-[#E3D8CA] bg-[#F2ECE4] overflow-hidden group"
                      >
                        <div className="aspect-[4/3] overflow-hidden">
                          <SafeImage
                            src={imgSrc}
                            alt={`Product preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 bg-[#1C1613]/85 text-[#FAF7F2] inline-flex items-center justify-center hover:bg-[#9E3B33] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="p-1.5 bg-[#FAF7F2] border-t border-[#E3D8CA] flex items-center justify-between">
                          {idx === 0 ? (
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#3D6B52]">
                              Cover Photo
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetCoverImage(idx)}
                              className="text-[10px] font-medium uppercase tracking-wider text-[#A67C52] hover:text-[#1C1613] cursor-pointer"
                            >
                              Set Cover
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Variants & Stock Matrix */}
              <div className="space-y-3 pt-4 border-t border-[#E3D8CA]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#1C1613]">
                      Available Lengths, NGN Price (₦) &amp; Stock
                    </span>
                    <p className="text-[11px] text-[#6E6259]">
                      Enter prices in whole Naira (e.g. 245000 for ₦245,000).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3D8CA] bg-[#F2ECE4] text-xs font-medium text-[#1C1613] hover:border-[#C59B6D] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Length</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {variants.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end bg-[#F2ECE4] p-3 border border-[#E3D8CA]"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase tracking-wider text-[#6E6259] mb-1">
                          Length
                        </label>
                        <input
                          required
                          value={row.length}
                          onChange={(e) => updateVariantRow(idx, 'length', e.target.value)}
                          placeholder='24"'
                          className="w-full px-2.5 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] uppercase tracking-wider text-[#6E6259] mb-1">
                          Lace / Type
                        </label>
                        <input
                          required
                          value={row.laceType}
                          onChange={(e) =>
                            updateVariantRow(idx, 'laceType', e.target.value)
                          }
                          placeholder="13x6 or Bundle Only"
                          className="w-full px-2.5 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase tracking-wider text-[#6E6259] mb-1">
                          Density
                        </label>
                        <input
                          required
                          value={row.density}
                          onChange={(e) =>
                            updateVariantRow(idx, 'density', e.target.value)
                          }
                          placeholder="200%"
                          className="w-full px-2.5 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase tracking-wider text-[#6E6259] mb-1">
                          Price (₦)
                        </label>
                        <input
                          required
                          type="number"
                          min={100}
                          value={row.priceNaira}
                          onChange={(e) =>
                            updateVariantRow(idx, 'priceNaira', e.target.value)
                          }
                          placeholder="245000"
                          className="w-full px-2.5 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs tabular-nums"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase tracking-wider text-[#6E6259] mb-1">
                          Stock Qty
                        </label>
                        <input
                          required
                          type="number"
                          min={0}
                          value={row.stockCount}
                          onChange={(e) =>
                            updateVariantRow(idx, 'stockCount', e.target.value)
                          }
                          placeholder="10"
                          className="w-full px-2.5 py-2 bg-[#FAF7F2] border border-[#E3D8CA] text-xs tabular-nums"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-1 flex justify-end sm:justify-center pb-1">
                        <button
                          type="button"
                          disabled={variants.length <= 1}
                          onClick={() => removeVariantRow(idx)}
                          aria-label="Remove length variant"
                          className="w-9 h-9 inline-flex items-center justify-center text-[#6E6259] hover:text-[#9E3B33] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3.5 bg-[#FAF7F2] border border-[#9E3B33] text-xs text-[#9E3B33]">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E3D8CA]">
                {editingProduct ? (
                  confirmDeleteId === editingProduct.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingId === editingProduct.id}
                        onClick={() => handleDelete(editingProduct.id)}
                        className="px-4 py-2.5 bg-[#9E3B33] text-[#FAF7F2] text-xs font-medium uppercase tracking-wider cursor-pointer"
                      >
                        {deletingId === editingProduct.id
                          ? 'Deleting...'
                          : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2.5 border border-[#E3D8CA] text-xs text-[#6E6259] cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editingProduct.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#E3D8CA] text-xs text-[#9E3B33] hover:border-[#9E3B33] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Piece</span>
                    </button>
                  )
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-5 py-2.5 border border-[#E3D8CA] text-xs uppercase tracking-wider text-[#6E6259] hover:text-[#1C1613] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || optimizingImages}
                    className="px-6 py-2.5 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider hover:bg-[#A67C52] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {saving
                      ? 'Saving...'
                      : editingProduct
                        ? 'Save Changes'
                        : 'Publish Product'}
                  </button>
                </div>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
