import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { ORDER_STAGES, getStageConfig } from '../../config/brand.ts';
import { useRouter } from '../../context/RouterContext.tsx';
import { cn, formatDateTime, formatPrice } from '../../lib/utils.ts';
import {
  buildWhatsappUpdateMessage,
  buildWhatsappUrl,
} from '../../lib/whatsapp.ts';
import type { NotificationDeliveryRecord, Order } from '../../types/store.ts';

interface FulfillmentDrawerProps {
  order: Order | null;
  onClose: () => void;
  getToken: () => Promise<string | null>;
  onOrderUpdated: (updated: Order) => void;
}

export function FulfillmentDrawer({
  order,
  onClose,
  getToken,
  onOrderUpdated,
}: FulfillmentDrawerProps) {
  const { navigate } = useRouter();
  const [status, setStatus] = useState<string>('ORDER_CONFIRMED');
  const [courierName, setCourierName] = useState('');
  const [courierPhone, setCourierPhone] = useState('');
  const [waybillNumber, setWaybillNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastDeliveryLog, setLastDeliveryLog] = useState<NotificationDeliveryRecord[] | null>(
    null
  );

  useEffect(() => {
    if (order) {
      setStatus(order.currentStatus);
      setCourierName(order.courierName || '');
      setCourierPhone(order.courierPhone || '');
      setWaybillNumber(order.waybillNumber || '');
      setEstimatedDelivery(order.estimatedDelivery || '');
      setNote(getStageConfig(order.currentStatus).defaultNote);
      setError(null);
      setCopied(false);
      setLastDeliveryLog(null);
    }
  }, [order]);

  const handleStageSelect = (nextKey: string) => {
    setStatus(nextKey);
    setNote(getStageConfig(nextKey).defaultNote);
  };

  const trackingUrl = useMemo(() => {
    if (!order) return '';
    const baseUrl =
      (import.meta.env.VITE_APP_URL as string | undefined) ||
      (typeof window !== 'undefined' ? window.location.origin : '');
    return `${baseUrl.replace(/\/$/, '')}/track/${encodeURIComponent(order.trackingCode)}`;
  }, [order]);

  const messageInput = useMemo(() => {
    if (!order) return null;
    return {
      customerName: order.customerName,
      trackingCode: order.trackingCode,
      status,
      note: note.trim() || getStageConfig(status).defaultNote,
      courierName: courierName.trim() || null,
      courierPhone: courierPhone.trim() || null,
      waybillNumber: waybillNumber.trim() || null,
      trackingUrl,
    };
  }, [order, status, note, courierName, courierPhone, waybillNumber, trackingUrl]);

  const whatsappUrl = useMemo(() => {
    if (!order || !messageInput) return '#';
    return buildWhatsappUrl(order.customerPhone, messageInput);
  }, [order, messageInput]);

  const handleCopyMessage = async () => {
    if (!messageInput) return;
    const text = buildWhatsappUpdateMessage(messageInput);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Clipboard access was denied by browser.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    setSaving(true);
    setError(null);

    try {
      const token = await getToken();
      if (!token) throw new Error('Admin session expired. Please sign in again.');

      const res = await fetch(`/api/odd/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          courierName: courierName.trim() || null,
          courierPhone: courierPhone.trim() || null,
          waybillNumber: waybillNumber.trim() || null,
          estimatedDelivery: estimatedDelivery.trim() || null,
          note: note.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update status.');
      }

      setLastDeliveryLog(data.notifiedChannels || []);
      onOrderUpdated(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={Boolean(order)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#1C1613]/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-xl bg-[#FAF7F2] border-l border-[#E3D8CA] flex flex-col shadow-2xl focus:outline-none">
          {order && (
            <>
              <div className="px-6 py-5 border-b border-[#E3D8CA] flex items-center justify-between gap-4">
                <div>
                  <Dialog.Title className="font-display text-2xl font-medium text-[#1C1613]">
                    Fulfillment ·{' '}
                    <span className="font-mono text-xl">{order.trackingCode}</span>
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-[#6E6259] mt-0.5">
                    {order.customerName} · {order.customerEmail} · {order.customerPhone}
                  </Dialog.Description>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/track/${encodeURIComponent(order.trackingCode)}`);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3D8CA] text-xs text-[#1C1613] hover:border-[#C59B6D] cursor-pointer"
                  >
                    <span>Buyer View</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close fulfillment drawer"
                    className="w-9 h-9 inline-flex items-center justify-center text-[#6E6259] hover:text-[#1C1613] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                {/* Notification Confirmation Banner */}
                {lastDeliveryLog && lastDeliveryLog.length > 0 && (
                  <div className="p-4 bg-[#3D6B52]/10 border border-[#3D6B52] space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#3D6B52]">
                      Status Saved &amp; Customer Email Processed
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-[#1C1613]">
                      {lastDeliveryLog.map((rec, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF7F2] border border-[#E3D8CA]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#3D6B52]" aria-hidden="true" />
                          <span>
                            {rec.status === 'SIMULATED'
                              ? 'Email Logged (Dev)'
                              : rec.status === 'FAILED'
                                ? 'Email Failed'
                                : 'Email Sent'}{' '}
                            <span className="text-[#6E6259]">({rec.provider})</span>
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Order Items & Destination */}
                <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#1C1613] font-semibold">
                    <span>
                      {order.items.length} Item{order.items.length > 1 ? 's' : ''} ·{' '}
                      {formatPrice(order.totalAmount)}
                    </span>
                    <span className="text-[#6E6259]">
                      Email Updates
                      {order.notifyWhatsapp ? ' · WhatsApp Opt-In' : ''}
                    </span>
                  </div>
                  <div className="text-[#6E6259] space-y-1">
                    {order.items.map((item) => (
                      <p key={item.id}>
                        {item.quantity}x {item.productName} ({item.variantSummary})
                      </p>
                    ))}
                  </div>
                  <p className="pt-1 border-t border-[#E3D8CA] text-[#6E6259]">
                    Ship to: {order.shippingAddress}, {order.city}, {order.state}
                  </p>
                </div>

                {/* One-Click Stage Buttons + Courier Inputs */}
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1613] mb-2">
                      One-Click Pipeline Stage
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ORDER_STAGES.map((st, idx) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => handleStageSelect(st.key)}
                          className={cn(
                            'px-3 py-2.5 text-left text-xs border transition-colors cursor-pointer',
                            status === st.key
                              ? 'border-[#1C1613] bg-[#1C1613] text-[#FAF7F2] font-medium'
                              : 'border-[#E3D8CA] bg-[#FAF7F2] text-[#6E6259] hover:border-[#C59B6D] hover:text-[#1C1613]'
                          )}
                        >
                          <span className="font-mono opacity-75 mr-1">0{idx + 1}.</span>
                          {st.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1">
                        Dispatch Rider / Courier
                      </label>
                      <input
                        type="text"
                        value={courierName}
                        onChange={(e) => setCourierName(e.target.value)}
                        placeholder="Adewale Musa · DHL Express"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1">
                        Rider Phone Number
                      </label>
                      <input
                        type="text"
                        value={courierPhone}
                        onChange={(e) => setCourierPhone(e.target.value)}
                        placeholder="+234 809 876 5432"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1">
                        Waybill Number
                      </label>
                      <input
                        type="text"
                        value={waybillNumber}
                        onChange={(e) => setWaybillNumber(e.target.value)}
                        placeholder="DHL-9948102-LOS"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] font-mono text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1">
                        Estimated Delivery
                      </label>
                      <input
                        type="text"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        placeholder="Dec 5, 2026"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#6E6259] mb-1">
                      Custom Customer Note
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder='e.g. Your 24" Body Wave unit has passed quality inspection and is out with DHL.'
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E3D8CA] text-sm text-[#1C1613] focus:outline-none focus:border-[#C59B6D]"
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-[#FAF7F2] border border-[#B87D3B] text-xs text-[#1C1613]">
                      {error}
                    </div>
                  )}

                  {/* Primary Email Save + Zero-Cost WhatsApp & Copy Controls */}
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="submit"
                        disabled={saving}
                        className="py-3.5 px-5 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#A67C52] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {saving ? 'Updating...' : 'Update Status & Send Email'}
                        </span>
                      </button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-3.5 px-5 bg-[#3D6B52] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#315843] transition-colors inline-flex items-center justify-center gap-2 text-center"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Send WhatsApp Update</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="w-full py-2.5 px-4 border border-[#E3D8CA] bg-[#F2ECE4] text-[#1C1613] text-xs font-medium uppercase tracking-wider hover:border-[#C59B6D] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#3D6B52]" aria-hidden="true" />
                          <span>Update Message Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#6E6259]" aria-hidden="true" />
                          <span>Copy Update Message (Instagram DM / SMS)</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Historical Notification & Event Log */}
                <div className="pt-4 border-t border-[#E3D8CA] space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6259]">
                    Notification &amp; Event History
                  </p>
                  <div className="space-y-3">
                    {order.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3.5 bg-[#F2ECE4]/60 border border-[#E3D8CA] space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1C1613]">
                            {getStageConfig(ev.status).label}
                          </span>
                          <span className="font-mono tabular-nums text-[#6E6259]">
                            {formatDateTime(ev.createdAt)}
                          </span>
                        </div>
                        <p className="text-[#6E6259]">{ev.note}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {ev.notifiedChannels.map((ch, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 text-[11px] text-[#3D6B52]"
                            >
                              {ch.channel === 'EMAIL' ? (
                                <Mail className="w-3 h-3" />
                              ) : ch.channel === 'WHATSAPP' ? (
                                <MessageSquare className="w-3 h-3" />
                              ) : (
                                <Smartphone className="w-3 h-3" />
                              )}
                              <span>
                                {ch.channel} {ch.status === 'FAILED' ? 'Failed' : '✓'}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
