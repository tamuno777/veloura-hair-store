import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/brand.ts';
import type { CartItem } from '../types/store.ts';

const CART_STORAGE_KEY = 'veloura_hair_bag_v1';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: number, quantity: number) => void;
  removeItem: (variantId: number) => void;
  clearCart: () => void;
  getVariantQuantity: (variantId: number) => number;
  totalCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  amountToFreeShippingCents: number;
  freeShippingProgress: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((incoming: CartItem) => {
    if (incoming.maxStock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === incoming.variantId);
      if (existing) {
        const nextQty = Math.min(incoming.maxStock, existing.quantity + incoming.quantity);
        return prev.map((i) =>
          i.variantId === incoming.variantId
            ? {
                ...i,
                maxStock: incoming.maxStock,
                unitPrice: incoming.unitPrice,
                quantity: nextQty,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          ...incoming,
          quantity: Math.min(incoming.maxStock, Math.max(1, incoming.quantity)),
        },
      ];
    });
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((variantId: number, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.variantId !== variantId);
      }
      return prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock, quantity) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((variantId: number) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getVariantQuantity = useCallback(
    (variantId: number) => {
      return items.find((i) => i.variantId === variantId)?.quantity || 0;
    },
    [items]
  );

  const metrics = useMemo(() => {
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotalCents = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const threshold = BRAND_CONFIG.freeShippingThresholdCents;
    const shippingCents =
      subtotalCents === 0 || subtotalCents >= threshold
        ? 0
        : BRAND_CONFIG.standardShippingCents;
    const totalCents = subtotalCents + shippingCents;
    const amountToFreeShippingCents = Math.max(0, threshold - subtotalCents);
    const freeShippingProgress = Math.min(100, Math.round((subtotalCents / threshold) * 100));

    return {
      totalCount,
      subtotalCents,
      shippingCents,
      totalCents,
      amountToFreeShippingCents,
      freeShippingProgress,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getVariantQuantity,
        ...metrics,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
