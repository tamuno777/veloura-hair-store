import type { NotificationDeliveryRecord } from '../../db/schema.ts';
import { formatPrice } from '../utils.ts';
import { sendAdminNewOrderEmail, sendOrderEmail } from './email.ts';
import type { EmailOrderItemSummary, NotificationOrderContext } from './templates.ts';

export interface OrderNotificationInput {
  trackingCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  status: string;
  note: string;
  courierName?: string | null;
  courierPhone?: string | null;
  waybillNumber?: string | null;
  estimatedDelivery?: string | null;
  shippingAddress?: string;
  city?: string;
  state?: string;
  items?: Array<{
    productName: string;
    variantSummary: string;
    quantity: number;
    unitPrice: number;
  }>;
  appBaseUrl: string;
}

function toEmailContext(input: OrderNotificationInput): NotificationOrderContext {
  const base = input.appBaseUrl.replace(/\/$/, '');
  const trackingUrl = `${base}/track/${encodeURIComponent(input.trackingCode)}`;
  const adminUrl = `${base}/odd/orders`;

  const formattedItems: EmailOrderItemSummary[] | undefined = input.items?.map((i) => ({
    productName: i.productName,
    variantSummary: i.variantSummary,
    quantity: i.quantity,
    unitPriceFormatted: formatPrice(i.unitPrice * i.quantity),
  }));

  return {
    trackingCode: input.trackingCode,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    totalAmountFormatted: formatPrice(input.totalAmount),
    status: input.status,
    note: input.note,
    courierName: input.courierName,
    courierPhone: input.courierPhone,
    waybillNumber: input.waybillNumber,
    estimatedDelivery: input.estimatedDelivery,
    shippingAddress: input.shippingAddress,
    city: input.city,
    state: input.state,
    items: formattedItems,
    trackingUrl,
    adminUrl,
  };
}

export async function dispatchOrderConfirmationNotifications(
  input: OrderNotificationInput
): Promise<NotificationDeliveryRecord[]> {
  const ctx = toEmailContext(input);
  const [customerEmailRecord] = await Promise.all([
    sendOrderEmail(ctx, 'CONFIRMATION'),
    sendAdminNewOrderEmail(ctx),
  ]);
  return [customerEmailRecord];
}

export async function dispatchOrderNotifications(
  input: OrderNotificationInput
): Promise<NotificationDeliveryRecord[]> {
  const ctx = toEmailContext(input);
  const emailRecord = await sendOrderEmail(ctx, 'STATUS_UPDATE');
  return [emailRecord];
}
