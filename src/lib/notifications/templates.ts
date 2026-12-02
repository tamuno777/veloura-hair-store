import { BRAND_CONFIG, getStageConfig } from '../../config/brand.ts';

export interface EmailOrderItemSummary {
  productName: string;
  variantSummary: string;
  quantity: number;
  unitPriceFormatted: string;
}

export interface NotificationOrderContext {
  trackingCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmountFormatted: string;
  status: string;
  note: string;
  courierName?: string | null;
  courierPhone?: string | null;
  waybillNumber?: string | null;
  estimatedDelivery?: string | null;
  shippingAddress?: string;
  city?: string;
  state?: string;
  items?: EmailOrderItemSummary[];
  trackingUrl: string;
  adminUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '#';
}

function renderItemsTable(items?: EmailOrderItemSummary[]): string {
  if (!items || items.length === 0) return '';
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E3D8CA;font-size:14px;color:#1C1613;">
          <strong>${escapeHtml(item.productName)}</strong><br/>
          <span style="font-size:12px;color:#6E6259;">${escapeHtml(item.variantSummary)} · Qty ${item.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #E3D8CA;font-size:14px;color:#1C1613;text-align:right;white-space:nowrap;">
          ${escapeHtml(item.unitPriceFormatted)}
        </td>
      </tr>`
    )
    .join('');

  return `
  <table style="width:100%;border-collapse:collapse;margin-top:20px;">
    <thead>
      <tr>
        <th style="text-align:left;padding-bottom:8px;border-bottom:1px solid #E3D8CA;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#6E6259;">Piece</th>
        <th style="text-align:right;padding-bottom:8px;border-bottom:1px solid #E3D8CA;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#6E6259;">Subtotal</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

export function buildOrderEmailHtml(
  ctx: NotificationOrderContext,
  kind: 'CONFIRMATION' | 'STATUS_UPDATE' = 'STATUS_UPDATE'
): {
  subject: string;
  html: string;
} {
  const stage = getStageConfig(ctx.status);
  const subject =
    kind === 'CONFIRMATION'
      ? `${BRAND_CONFIG.name} · Order Confirmed (${ctx.trackingCode})`
      : `${BRAND_CONFIG.name} · Order ${ctx.trackingCode} — ${stage.label}`;

  const heading =
    kind === 'CONFIRMATION'
      ? `Thank you, ${escapeHtml(ctx.customerName)}. Your order ${escapeHtml(ctx.trackingCode)} is confirmed.`
      : `Hello ${escapeHtml(ctx.customerName)}, your order ${escapeHtml(ctx.trackingCode)} has a new update.`;

  const courierSection =
    ctx.courierName || ctx.courierPhone || ctx.waybillNumber
      ? `
      <div style="margin-top:20px;padding:16px;background:#F2ECE4;border:1px solid #E3D8CA;">
        <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#6E6259;">Dispatch &amp; Courier Details</p>
        ${ctx.courierName ? `<p style="margin:4px 0;font-size:14px;color:#1C1613;"><strong>Courier:</strong> ${escapeHtml(ctx.courierName)}</p>` : ''}
        ${ctx.courierPhone ? `<p style="margin:4px 0;font-size:14px;color:#1C1613;"><strong>Rider Phone:</strong> ${escapeHtml(ctx.courierPhone)}</p>` : ''}
        ${ctx.waybillNumber ? `<p style="margin:4px 0;font-size:14px;color:#1C1613;"><strong>Waybill:</strong> ${escapeHtml(ctx.waybillNumber)}</p>` : ''}
      </div>`
      : '';

  const itemsSection = kind === 'CONFIRMATION' ? renderItemsTable(ctx.items) : '';

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:0;background:#FAF7F2;color:#1C1613;font-family:'Plus Jakarta Sans',Helvetica,Arial,sans-serif;">
      <div style="max-width:600px;margin:0 auto;padding:40px 24px;">
        <div style="border-bottom:1px solid #E3D8CA;padding-bottom:20px;margin-bottom:28px;">
          <p style="margin:0;font-family:Georgia,serif;font-size:24px;letter-spacing:0.14em;color:#1C1613;">${escapeHtml(BRAND_CONFIG.name)}</p>
          <p style="margin:6px 0 0;font-size:12px;color:#6E6259;">${escapeHtml(BRAND_CONFIG.atelierLocation)}</p>
        </div>

        <span style="display:inline-block;padding:5px 12px;background:#F2ECE4;border:1px solid #C59B6D;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#A67C52;">
          ${escapeHtml(stage.label)}
        </span>

        <h1 style="margin:16px 0;font-family:Georgia,serif;font-size:28px;font-weight:500;line-height:1.25;color:#1C1613;">
          ${heading}
        </h1>

        <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1C1613;">
          ${escapeHtml(ctx.note)}
        </p>

        ${itemsSection}
        ${courierSection}

        <div style="margin-top:28px;">
          <a href="${safeHref(ctx.trackingUrl)}" style="display:inline-block;padding:14px 28px;background:#1C1613;color:#FAF7F2;text-decoration:none;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;">
            Track Your Order Live
          </a>
        </div>

        <p style="margin:28px 0 0;font-size:12px;line-height:1.6;color:#6E6259;">
          Tracking Code: <strong>${escapeHtml(ctx.trackingCode)}</strong> · Order Total: ${escapeHtml(ctx.totalAmountFormatted)}${ctx.estimatedDelivery ? ` · Estimated Delivery: ${escapeHtml(ctx.estimatedDelivery)}` : ''}<br/>
          Concierge Support: ${escapeHtml(BRAND_CONFIG.supportEmail)}
        </p>
      </div>
    </body>
  </html>`;

  return { subject, html };
}

export function buildAdminNewOrderEmailHtml(ctx: NotificationOrderContext): {
  subject: string;
  html: string;
} {
  const subject = `[New Order] ${BRAND_CONFIG.name} · ${ctx.trackingCode} (${ctx.totalAmountFormatted})`;
  const addressLine = [ctx.shippingAddress, ctx.city, ctx.state].filter(Boolean).join(', ');

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:0;background:#FAF7F2;color:#1C1613;font-family:'Plus Jakarta Sans',Helvetica,Arial,sans-serif;">
      <div style="max-width:600px;margin:0 auto;padding:36px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#A67C52;">New Atelier Order Received</p>
        <h1 style="margin:8px 0 16px;font-family:Georgia,serif;font-size:26px;font-weight:500;color:#1C1613;">
          Order ${escapeHtml(ctx.trackingCode)} · ${escapeHtml(ctx.totalAmountFormatted)}
        </h1>

        <div style="padding:16px;background:#F2ECE4;border:1px solid #E3D8CA;font-size:14px;line-height:1.6;">
          <p style="margin:0;"><strong>Customer:</strong> ${escapeHtml(ctx.customerName)}</p>
          <p style="margin:4px 0 0;"><strong>Email:</strong> ${escapeHtml(ctx.customerEmail)}</p>
          <p style="margin:4px 0 0;"><strong>Phone (WhatsApp):</strong> ${escapeHtml(ctx.customerPhone)}</p>
          ${addressLine ? `<p style="margin:4px 0 0;"><strong>Ship To:</strong> ${escapeHtml(addressLine)}</p>` : ''}
        </div>

        ${renderItemsTable(ctx.items)}

        <div style="margin-top:26px;">
          <a href="${safeHref(ctx.adminUrl || ctx.trackingUrl)}" style="display:inline-block;padding:12px 24px;background:#1C1613;color:#FAF7F2;text-decoration:none;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;">
            Open Atelier Fulfillment Console
          </a>
        </div>
      </div>
    </body>
  </html>`;

  return { subject, html };
}
