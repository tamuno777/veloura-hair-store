import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface NotificationDeliveryRecord {
  channel: 'EMAIL' | 'WHATSAPP' | 'SMS';
  status: 'SENT' | 'SIMULATED' | 'FAILED';
  provider: string;
  recipient: string;
  timestamp: string;
  detail?: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull().default('CUSTOMER'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  subtitle: text('subtitle').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  texture: text('texture').notNull(),
  origin: text('origin').notNull().default('100% Unprocessed Raw Virgin Donor Hair'),
  images: jsonb('images').$type<string[]>().notNull(),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  length: text('length').notNull(),
  laceType: text('lace_type').notNull(),
  density: text('density').notNull(),
  price: integer('price').notNull(),
  stockCount: integer('stock_count').notNull().default(10),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  trackingCode: text('tracking_code').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  notifyWhatsapp: boolean('notify_whatsapp').notNull().default(true),
  notifySms: boolean('notify_sms').notNull().default(false),
  shippingAddress: text('shipping_address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  deliveryNotes: text('delivery_notes'),
  totalAmount: integer('total_amount').notNull(),
  paymentStatus: text('payment_status').notNull().default('PENDING'),
  paystackRef: text('paystack_ref'),
  currentStatus: text('current_status').notNull().default('ORDER_CONFIRMED'),
  courierName: text('courier_name'),
  courierPhone: text('courier_phone'),
  waybillNumber: text('waybill_number'),
  estimatedDelivery: text('estimated_delivery'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id').references(() => products.id, {
    onDelete: 'set null',
  }),
  variantId: integer('variant_id').references(() => productVariants.id, {
    onDelete: 'set null',
  }),
  productName: text('product_name').notNull(),
  variantSummary: text('variant_summary').notNull(),
  imageUrl: text('image_url'),
  quantity: integer('quantity').notNull(),
  unitPrice: integer('unit_price').notNull(),
});

export const orderStatusEvents = pgTable('order_status_events', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull(),
  note: text('note').notNull(),
  notifiedChannels: jsonb('notified_channels')
    .$type<NotificationDeliveryRecord[]>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productsRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderStatusEvents),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const orderStatusEventsRelations = relations(orderStatusEvents, ({ one }) => ({
  order: one(orders, {
    fields: [orderStatusEvents.orderId],
    references: [orders.id],
  }),
}));
