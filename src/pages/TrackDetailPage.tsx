import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Smartphone,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { SafeImage } from '../components/storefront/SafeImage.tsx';
import { ORDER_STAGES, getStageConfig, getStageIndex } from '../config/brand.ts';
import { useRouter } from '../context/RouterContext.tsx';
import { cn, formatDateTime, formatPrice } from '../lib/utils.ts';
import type { Order } from '../types/store.ts';

export function TrackDetailPage({ code }: { code: string }) {
  const { navigate } = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/orders/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Order not found.');
        return data as { order: Order };
      })
      .then((data) => {
        if (!cancelled) {
          setOrder(data.order);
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
  }, [code]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-6 sm:px-8 py-16 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-[#F2ECE4]" />
        <div className="h-44 w-full bg-[#F2ECE4]" />
        <div className="h-64 w-full bg-[#F2ECE4]" />
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl text-[#1C1613]">Order Not Found</h1>
        <p className="text-sm text-[#6E6259]">
          {error || 'We could not locate an order with that tracking code.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/track')}
          className="px-6 py-3 bg-[#1C1613] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
        >
          Search Another Order
        </button>
      </main>
    );
  }

  const currentStageIdx = getStageIndex(order.currentStatus);
  const currentStage = getStageConfig(order.currentStatus);
  const isDelivered = order.currentStatus === 'DELIVERED';
  const progressRatio = currentStageIdx / (ORDER_STAGES.length - 1);

  return (
    <main className="max-w-6xl mx-auto px-6 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/track')}
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6E6259] hover:text-[#1C1613] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Track Another Order</span>
        </button>

        <span
          className={cn(
            'inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border',
            isDelivered
              ? 'border-[#3D6B52] text-[#3D6B52] bg-[#3D6B52]/10'
              : 'border-[#B87D3B] text-[#B87D3B] bg-[#B87D3B]/10'
          )}
        >
          {isDelivered ? (
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{currentStage.label}</span>
        </span>
      </div>

      {/* Header Summary */}
      <section className="pb-8 border-b border-[#E3D8CA] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-2">
            Order Tracking Reference
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1C1613]">
            <span className="font-mono tracking-normal text-3xl sm:text-4xl">
              {order.trackingCode}
            </span>
          </h1>
          <p className="mt-2 text-sm text-[#6E6259]">
            Prepared for <strong className="text-[#1C1613]">{order.customerName}</strong> · Placed{' '}
            <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-8 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6E6259]">
              Estimated Delivery
            </p>
            <p className="mt-1 font-medium text-[#1C1613] tabular-nums">
              {order.estimatedDelivery || '3–5 Business Days'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6E6259]">
              Order Total
            </p>
            <p className="mt-1 font-semibold text-[#1C1613] tabular-nums">
              {formatPrice(order.totalAmount)}
            </p>
          </div>
        </div>
      </section>

      {/* 6-Stage Animated Status Pipeline */}
      <section className="bg-[#F2ECE4] border border-[#E3D8CA] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium text-[#1C1613]">
            Fulfillment Pipeline
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#6E6259]">
            Stage {currentStageIdx + 1} of {ORDER_STAGES.length}
          </span>
        </div>

        {/* Desktop Horizontal Animated Pipeline */}
        <div className="hidden md:block relative pt-3 pb-2">
          <div className="absolute top-[22px] left-6 right-6 h-[2px] bg-[#E3D8CA]" />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: progressRatio }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left' }}
            className={cn(
              'absolute top-[22px] left-6 right-6 h-[2px]',
              isDelivered ? 'bg-[#3D6B52]' : 'bg-[#C59B6D]'
            )}
          />

          <div className="relative grid grid-cols-6 gap-3">
            {ORDER_STAGES.map((stage, idx) => {
              const completed = idx < currentStageIdx;
              const active = idx === currentStageIdx;

              return (
                <div key={stage.key} className="flex flex-col items-start pr-2">
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: idx * 0.06 }}
                    className={cn(
                      'w-6 h-6 flex items-center justify-center border text-xs font-mono mb-3 transition-colors',
                      completed
                        ? 'bg-[#3D6B52] border-[#3D6B52] text-[#FAF7F2]'
                        : active
                          ? isDelivered
                            ? 'bg-[#3D6B52] border-[#3D6B52] text-[#FAF7F2]'
                            : 'bg-[#1C1613] border-[#1C1613] text-[#FAF7F2]'
                          : 'bg-[#FAF7F2] border-[#E3D8CA] text-[#6E6259]'
                    )}
                  >
                    {completed || (active && isDelivered) ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </motion.div>

                  <p
                    className={cn(
                      'text-xs font-semibold leading-snug',
                      active || completed ? 'text-[#1C1613]' : 'text-[#6E6259]'
                    )}
                  >
                    {stage.label}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6E6259] leading-relaxed">
                    {stage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Vertical Animated Pipeline */}
        <div className="md:hidden space-y-4">
          {ORDER_STAGES.map((stage, idx) => {
            const completed = idx < currentStageIdx;
            const active = idx === currentStageIdx;
            return (
              <div key={stage.key} className="flex items-start gap-3.5">
                <div
                  className={cn(
                    'w-6 h-6 shrink-0 mt-0.5 flex items-center justify-center border text-xs font-mono',
                    completed || (active && isDelivered)
                      ? 'bg-[#3D6B52] border-[#3D6B52] text-[#FAF7F2]'
                      : active
                        ? 'bg-[#1C1613] border-[#1C1613] text-[#FAF7F2]'
                        : 'bg-[#FAF7F2] border-[#E3D8CA] text-[#6E6259]'
                  )}
                >
                  {completed || (active && isDelivered) ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>
                <div>
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      active || completed ? 'text-[#1C1613]' : 'text-[#6E6259]'
                    )}
                  >
                    {stage.label}
                  </p>
                  <p className="text-xs text-[#6E6259] mt-0.5">{stage.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Timestamped Activity Log */}
        <section className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-2xl font-medium text-[#1C1613]">
            Atelier &amp; Transit Activity Log
          </h2>

          <div className="divide-y divide-[#E3D8CA] border-t border-b border-[#E3D8CA]">
            {[...order.events].reverse().map((ev) => {
              const st = getStageConfig(ev.status);
              return (
                <div key={ev.id} className="py-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#A67C52]">
                      {st.label}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#6E6259]">
                      {formatDateTime(ev.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#1C1613] leading-relaxed">{ev.note}</p>

                  {ev.notifiedChannels && ev.notifiedChannels.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#6E6259]">
                      {ev.notifiedChannels.map((ch, idx) => (
                        <span
                          key={`${ch.channel}-${idx}`}
                          className="inline-flex items-center gap-1"
                        >
                          {ch.channel === 'EMAIL' ? (
                            <Mail className="w-3 h-3 text-[#3D6B52]" aria-hidden="true" />
                          ) : ch.channel === 'WHATSAPP' ? (
                            <MessageSquare
                              className="w-3 h-3 text-[#3D6B52]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Smartphone
                              className="w-3 h-3 text-[#3D6B52]"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {ch.channel === 'EMAIL'
                              ? 'Email'
                              : ch.channel === 'WHATSAPP'
                                ? 'WhatsApp'
                                : 'SMS'}{' '}
                            {ch.status === 'FAILED' ? 'Failed' : 'Notified'}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Courier Details, Destination & Purchased Items */}
        <aside className="lg:col-span-5 space-y-6">
          {(order.courierName || order.courierPhone || order.waybillNumber) && (
            <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#A67C52]">
                <Truck className="w-4 h-4" aria-hidden="true" />
                <span>Dispatch Courier Details</span>
              </div>
              {order.courierName && (
                <p className="text-sm font-semibold text-[#1C1613]">
                  {order.courierName}
                </p>
              )}
              {order.courierPhone && (
                <p className="inline-flex items-center gap-2 text-sm text-[#6E6259] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#A67C52]" aria-hidden="true" />
                  <span>{order.courierPhone}</span>
                </p>
              )}
              {order.waybillNumber && (
                <p className="text-xs text-[#6E6259]">
                  Waybill:{' '}
                  <span className="font-mono font-medium text-[#1C1613]">
                    {order.waybillNumber}
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="border border-[#E3D8CA] p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#6E6259]">
              <MapPin className="w-4 h-4 text-[#A67C52]" aria-hidden="true" />
              <span>Delivery Destination</span>
            </div>
            <p className="text-sm font-medium text-[#1C1613]">{order.customerName}</p>
            <p className="text-sm text-[#6E6259]">
              {order.shippingAddress}, {order.city}, {order.state}
            </p>
            {order.deliveryNotes && (
              <p className="text-xs text-[#6E6259] italic">
                Note: {order.deliveryNotes}
              </p>
            )}
          </div>

          <div className="border border-[#E3D8CA] p-6 space-y-4">
            <h3 className="font-display text-xl font-medium text-[#1C1613]">
              Pieces in This Order
            </h3>
            <div className="divide-y divide-[#E3D8CA]">
              {order.items.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex gap-3.5">
                  <div className="w-14 h-16 bg-[#F2ECE4] shrink-0 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#1C1613] truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-[#6E6259] mt-0.5">
                      {item.variantSummary} · Qty {item.quantity}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-[#1C1613] mt-1">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
