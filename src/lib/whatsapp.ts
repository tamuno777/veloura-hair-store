import { BRAND_CONFIG, getStageConfig } from '../config/brand.ts';

export function formatWhatsappPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  // Convert leading 0 Nigerian numbers (e.g. 08012345678) to 2348012345678
  if (digits.startsWith('0') && digits.length >= 10) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export interface WhatsappMessageInput {
  customerName: string;
  trackingCode: string;
  status: string;
  note: string;
  courierName?: string | null;
  courierPhone?: string | null;
  waybillNumber?: string | null;
  trackingUrl: string;
}

export function buildWhatsappUpdateMessage(input: WhatsappMessageInput): string {
  const stage = getStageConfig(input.status);
  const lines = [
    `Hello ${input.customerName},`,
    ``,
    `Your *${BRAND_CONFIG.name}* order *${input.trackingCode}* is now: *${stage.label}*.`,
    ``,
    input.note,
  ];

  if (input.courierName || input.courierPhone || input.waybillNumber) {
    lines.push('');
    if (input.courierName) lines.push(`Courier: ${input.courierName}`);
    if (input.courierPhone) lines.push(`Rider Phone: ${input.courierPhone}`);
    if (input.waybillNumber) lines.push(`Waybill: ${input.waybillNumber}`);
  }

  lines.push('', `Track live progress: ${input.trackingUrl}`);
  return lines.join('\n');
}

export function buildWhatsappUrl(
  phone: string,
  input: WhatsappMessageInput
): string {
  const formatted = formatWhatsappPhone(phone);
  const message = buildWhatsappUpdateMessage(input);
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}
