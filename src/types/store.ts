export interface ProductVariant {
  id: number;
  productId: number;
  length: string;
  laceType: string;
  density: string;
  price: number;
  stockCount: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  category: string;
  texture: string;
  origin: string;
  images: string[];
  featured: boolean;
  createdAt: string;
  variants: ProductVariant[];
}

export interface NotificationDeliveryRecord {
  channel: 'EMAIL' | 'WHATSAPP' | 'SMS';
  status: 'SENT' | 'SIMULATED' | 'FAILED';
  provider: string;
  recipient: string;
  timestamp: string;
  detail?: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number | null;
  variantId: number | null;
  productName: string;
  variantSummary: string;
  imageUrl: string | null;
  quantity: number;
  unitPrice: number;
}

export interface OrderStatusEvent {
  id: number;
  orderId: number;
  status: string;
  note: string;
  notifiedChannels: NotificationDeliveryRecord[];
  createdAt: string;
}

export interface Order {
  id: number;
  trackingCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notifyWhatsapp: boolean;
  notifySms: boolean;
  shippingAddress: string;
  city: string;
  state: string;
  deliveryNotes: string | null;
  totalAmount: number;
  paymentStatus: string;
  paystackRef: string | null;
  currentStatus: string;
  courierName: string | null;
  courierPhone: string | null;
  waybillNumber: string | null;
  estimatedDelivery: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  events: OrderStatusEvent[];
}

export interface AdminOverviewStats {
  totalRevenue: number;
  activeToProcess: number;
  dispatchedCount: number;
  deliveredCount: number;
  totalOrders: number;
}

export interface CartItem {
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  imageUrl: string;
  length: string;
  laceType: string;
  density: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}
