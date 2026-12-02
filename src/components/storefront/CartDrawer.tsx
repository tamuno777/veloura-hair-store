import * as Dialog from '@radix-ui/react-dialog';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BRAND_CONFIG } from '../../config/brand.ts';
import { useCart } from '../../context/CartContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import { formatPrice } from '../../lib/utils.ts';
import { SafeImage } from './SafeImage.tsx';

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotalCents,
    shippingCents,
    totalCents,
    amountToFreeShippingCents,
    freeShippingProgress,
  } = useCart();
  const { navigate } = useRouter();

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-50 bg-[#1C1613]/45 backdrop-blur-[2px]"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild>
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#FAF7F2] border-l border-[#E3D8CA] flex flex-col shadow-2xl focus:outline-none"
              >
                <div className="px-6 py-5 border-b border-[#E3D8CA] flex items-center justify-between">
                  <div>
                    <Dialog.Title className="font-display text-2xl font-medium tracking-wide text-[#1C1613]">
                      Your Silk Bag
                    </Dialog.Title>
                    <Dialog.Description className="text-xs text-[#6E6259] mt-0.5">
                      Complimentary silk dust bag included with every unit
                    </Dialog.Description>
                  </div>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close bag"
                    className="w-10 h-10 inline-flex items-center justify-center text-[#6E6259] hover:text-[#1C1613] hover:bg-[#F2ECE4] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Free Express Shipping Progress */}
                <div className="px-6 py-3.5 bg-[#F2ECE4] border-b border-[#E3D8CA]">
                  <div className="flex items-center justify-between text-xs text-[#1C1613] mb-2">
                    {amountToFreeShippingCents === 0 && subtotalCents > 0 ? (
                      <span className="font-medium text-[#3D6B52]">
                        Complimentary Express Delivery unlocked
                      </span>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="tabular-nums">
                          {formatPrice(
                            subtotalCents === 0
                              ? BRAND_CONFIG.freeShippingThresholdCents
                              : amountToFreeShippingCents
                          )}
                        </strong>{' '}
                        for complimentary express shipping
                      </span>
                    )}
                    <span className="tabular-nums text-[#6E6259]">
                      {freeShippingProgress}%
                    </span>
                  </div>
                  <div className="h-1 w-full bg-[#E3D8CA] overflow-hidden">
                    <div
                      className="h-full bg-[#C59B6D] transition-all duration-300"
                      style={{ width: `${freeShippingProgress}%` }}
                    />
                  </div>
                </div>

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-16">
                      <p className="font-display text-2xl text-[#1C1613] mb-2">
                        Your bag is currently empty
                      </p>
                      <p className="text-sm text-[#6E6259] max-w-xs mb-6">
                        Explore our single-donor raw straight bundles, Swiss HD frontals, and custom glueless units.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          closeDrawer();
                          navigate('/shop');
                        }}
                        className="px-6 py-3 bg-[#1C1613] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase hover:bg-[#A67C52] transition-colors cursor-pointer"
                      >
                        Explore Collections
                      </button>
                    </div>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.variantId}
                        className="flex gap-4 pb-5 border-b border-[#E3D8CA] last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            closeDrawer();
                            navigate(`/shop/${item.productSlug}`);
                          }}
                          className="w-20 h-24 shrink-0 bg-[#F2ECE4] overflow-hidden cursor-pointer"
                        >
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-full h-full object-cover"
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  closeDrawer();
                                  navigate(`/shop/${item.productSlug}`);
                                }}
                                className="text-left text-sm font-semibold text-[#1C1613] hover:text-[#A67C52] transition-colors line-clamp-1 cursor-pointer"
                              >
                                {item.productName}
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${item.productName}`}
                                onClick={() => removeItem(item.variantId)}
                                className="text-[#6E6259] hover:text-[#1C1613] p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-xs text-[#6E6259] mt-1">
                              {item.length} ·{' '}
                              {item.laceType === 'Bundle Only'
                                ? 'Bundle Only'
                                : `Lace ${item.laceType}`}{' '}
                              · {item.density}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-[#E3D8CA] bg-[#FAF7F2]">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  updateQuantity(item.variantId, item.quantity - 1)
                                }
                                className="w-8 h-8 inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F2ECE4] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-medium tabular-nums text-[#1C1613]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={item.quantity >= item.maxStock}
                                onClick={() =>
                                  updateQuantity(item.variantId, item.quantity + 1)
                                }
                                className="w-8 h-8 inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F2ECE4] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="text-right">
                              <span className="text-sm font-semibold tabular-nums text-[#1C1613]">
                                {formatPrice(item.unitPrice * item.quantity)}
                              </span>
                              {item.quantity >= item.maxStock && (
                                <p className="text-[10px] text-[#B87D3B] tabular-nums">
                                  Max available ({item.maxStock})
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Drawer Footer */}
                {items.length > 0 && (
                  <div className="px-6 py-5 border-t border-[#E3D8CA] bg-[#F2ECE4]/60 space-y-3">
                    <div className="flex items-center justify-between text-sm text-[#6E6259]">
                      <span>Subtotal</span>
                      <span className="tabular-nums text-[#1C1613]">
                        {formatPrice(subtotalCents)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-[#6E6259]">
                      <span>Express Courier</span>
                      <span className="tabular-nums text-[#1C1613]">
                        {shippingCents === 0 ? 'Complimentary' : formatPrice(shippingCents)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-[#E3D8CA] flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#1C1613]">
                        Estimated Total
                      </span>
                      <span className="text-lg font-semibold tabular-nums text-[#1C1613]">
                        {formatPrice(totalCents)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckout}
                      className="w-full py-3.5 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-medium tracking-widest uppercase hover:bg-[#A67C52] transition-colors cursor-pointer"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
