import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { z } from 'zod';
import { inArray } from 'drizzle-orm';
import { BRAND_CONFIG, ORDER_STAGES, getStageConfig } from './src/config/brand.ts';
import { db } from './src/db/index.ts';
import {
  decrementVariantStock,
  eq,
  getAdminOverviewStats,
  getOrderById,
  getOrderByPaystackRef,
  getOrderByTrackingCode,
  getProductBySlug,
  listAllOrders,
  listProductsWithVariants,
  orderItems,
  orderStatusEvents,
  orders,
  productVariants,
  products,
  recordOrderStatusEvent,
} from './src/db/queries.ts';
import {
  dispatchOrderConfirmationNotifications,
  dispatchOrderNotifications,
} from './src/lib/notifications/index.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Capture rawBody for Paystack HMAC-SHA512 webhook signature verification
app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

function getAppBaseUrl(req: express.Request): string {
  if (process.env.VITE_APP_URL) return process.env.VITE_APP_URL;
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function generateTrackingCode(): string {
  const num = crypto.randomInt(10000, 99999);
  return `VLR-${num}`;
}

async function generateUniqueTrackingCode(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = generateTrackingCode();
    const existing = await getOrderByTrackingCode(candidate);
    if (!existing) return candidate;
  }
  return `VLR-${Date.now().toString().slice(-5)}`;
}

function computeEstimatedDelivery(): string {
  const eta = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
  return eta.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ---------- PUBLIC CONFIG & HEALTH ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/config/public', (_req, res) => {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY || '';
  const paystackPublicKey = process.env.VITE_PAYSTACK_PUBLIC_KEY || null;
  res.json({
    paystackConfigured: Boolean(paystackSecret),
    paystackTestMode: paystackSecret.startsWith('sk_test_'),
    paystackPublicKey,
  });
});

// ---------- PUBLIC STOREFRONT CATALOG ----------
app.get('/api/products', async (req, res) => {
  try {
    const allProducts = await listProductsWithVariants();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const texture = typeof req.query.texture === 'string' ? req.query.texture.trim() : '';
    const laceType = typeof req.query.laceType === 'string' ? req.query.laceType.trim() : '';
    const length = typeof req.query.length === 'string' ? req.query.length.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) * 100 : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) * 100 : null;

    let filtered = allProducts.filter((p) => {
      if (category && category !== 'All' && p.category !== category) return false;
      if (texture && texture !== 'All' && p.texture !== texture) return false;
      if (
        search &&
        !p.name.toLowerCase().includes(search) &&
        !p.subtitle.toLowerCase().includes(search) &&
        !p.category.toLowerCase().includes(search)
      ) {
        return false;
      }

      const matchingVariants = p.variants.filter((v) => {
        if (laceType && laceType !== 'All') {
          if (laceType === 'HD Lace' && !['5x5', '13x4', '13x6'].includes(v.laceType)) {
            return false;
          }
          if (laceType === 'Transparent Lace' && v.laceType !== '4x4') {
            return false;
          }
          if (
            !['HD Lace', 'Transparent Lace'].includes(laceType) &&
            v.laceType !== laceType
          ) {
            return false;
          }
        }
        if (length && length !== 'All' && v.length !== length) return false;
        if (minPrice !== null && !Number.isNaN(minPrice) && v.price < minPrice) return false;
        if (maxPrice !== null && !Number.isNaN(maxPrice) && v.price > maxPrice) return false;
        return true;
      });

      return matchingVariants.length > 0;
    });

    const minVariantPrice = (p: (typeof allProducts)[number]) =>
      p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0;

    if (sort === 'price-asc') {
      filtered = [...filtered].sort((a, b) => minVariantPrice(a) - minVariantPrice(b));
    } else if (sort === 'price-desc') {
      filtered = [...filtered].sort((a, b) => minVariantPrice(b) - minVariantPrice(a));
    } else if (sort === 'newest') {
      filtered = [...filtered].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    res.json({ products: filtered });
  } catch (error) {
    console.error('GET /api/products error:', error);
    res.status(500).json({ error: 'Unable to load products right now.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await getProductBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ product });
  } catch (error) {
    console.error('GET /api/products/:slug error:', error);
    res.status(500).json({ error: 'Unable to load product.' });
  }
});

// ---------- CHECKOUT & PAYSTACK ----------
const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(180),
  customerPhone: z.string().trim().min(7).max(30),
  notifyWhatsapp: z.boolean().default(true),
  notifySms: z.boolean().default(false),
  shippingAddress: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  deliveryNotes: z.string().trim().max(400).optional().default(''),
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

async function finalizePaidOrder(
  orderId: number,
  appBaseUrl: string,
  paystackRef?: string
) {
  const existingOrder = await getOrderById(orderId);
  if (!existingOrder) return null;

  if (existingOrder.paymentStatus === 'PAID') {
    return existingOrder;
  }

  await db
    .update(orders)
    .set({
      paymentStatus: 'PAID',
      currentStatus: 'ORDER_CONFIRMED',
      ...(paystackRef ? { paystackRef } : {}),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, orderId));

  for (const item of existingOrder.items) {
    if (item.variantId) {
      await decrementVariantStock(item.variantId, item.quantity);
    }
  }

  const stage = getStageConfig('ORDER_CONFIRMED');
  const note = `Payment verified. Your order (${existingOrder.items.length} item${
    existingOrder.items.length > 1 ? 's' : ''
  }) has been queued in the ${BRAND_CONFIG.name} atelier.`;

  const notifiedChannels = await dispatchOrderConfirmationNotifications({
    trackingCode: existingOrder.trackingCode,
    customerName: existingOrder.customerName,
    customerEmail: existingOrder.customerEmail,
    customerPhone: existingOrder.customerPhone,
    totalAmount: existingOrder.totalAmount,
    status: stage.key,
    note,
    estimatedDelivery: existingOrder.estimatedDelivery,
    shippingAddress: existingOrder.shippingAddress,
    city: existingOrder.city,
    state: existingOrder.state,
    items: existingOrder.items.map((item) => ({
      productName: item.productName,
      variantSummary: item.variantSummary,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    appBaseUrl,
  });

  await db.insert(orderStatusEvents).values({
    orderId,
    status: stage.key,
    note,
    notifiedChannels,
  });

  return getOrderById(orderId);
}

app.post('/api/checkout', async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Please check your checkout details.',
      issues: parsed.error.issues,
    });
  }

  const input = parsed.data;

  try {
    const variantIds = [...new Set(input.items.map((i) => i.variantId))];
    const dbVariants = await db.query.productVariants.findMany({
      where: inArray(productVariants.id, variantIds),
      with: { product: true },
    });

    const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

    let subtotalCents = 0;
    const preparedItems: Array<{
      productId: number;
      variantId: number;
      productName: string;
      variantSummary: string;
      imageUrl: string | null;
      quantity: number;
      unitPrice: number;
    }> = [];

    for (const reqItem of input.items) {
      const variant = variantMap.get(reqItem.variantId);
      if (!variant || !variant.product) {
        return res.status(400).json({ error: 'Selected hair variant is no longer available.' });
      }
      if (variant.stockCount < reqItem.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${variant.product.name} (${variant.length}). Only ${variant.stockCount} remaining.`,
        });
      }
      subtotalCents += variant.price * reqItem.quantity;
      preparedItems.push({
        productId: variant.product.id,
        variantId: variant.id,
        productName: variant.product.name,
        variantSummary: `${variant.length} · ${variant.laceType === 'Bundle Only' ? 'Bundle Only' : `Lace ${variant.laceType}`} · ${variant.density} Density`,
        imageUrl: variant.product.images[0] || null,
        quantity: reqItem.quantity,
        unitPrice: variant.price,
      });
    }

    const shippingCents =
      subtotalCents >= BRAND_CONFIG.freeShippingThresholdCents
        ? 0
        : BRAND_CONFIG.standardShippingCents;
    const totalAmount = subtotalCents + shippingCents;

    const trackingCode = await generateUniqueTrackingCode();
    const paystackRef = `VLR_${trackingCode.replace('-', '')}_${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
    const estimatedDelivery = computeEstimatedDelivery();

    const [createdOrder] = await db
      .insert(orders)
      .values({
        trackingCode,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        notifyWhatsapp: input.notifyWhatsapp,
        notifySms: input.notifySms,
        shippingAddress: input.shippingAddress,
        city: input.city,
        state: input.state,
        deliveryNotes: input.deliveryNotes || null,
        totalAmount,
        paymentStatus: 'PENDING',
        paystackRef,
        currentStatus: 'ORDER_CONFIRMED',
        estimatedDelivery,
      })
      .returning();

    await db.insert(orderItems).values(
      preparedItems.map((item) => ({
        orderId: createdOrder.id,
        ...item,
      }))
    );

    const appBaseUrl = getAppBaseUrl(req);
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;

    if (paystackSecret) {
      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: input.customerEmail,
          amount: totalAmount,
          reference: paystackRef,
          currency: BRAND_CONFIG.currency.code,
          callback_url: `${appBaseUrl.replace(/\/$/, '')}/checkout?verify=1&reference=${encodeURIComponent(paystackRef)}&trackingCode=${encodeURIComponent(trackingCode)}`,
          metadata: {
            trackingCode,
            orderId: createdOrder.id,
          },
        }),
      });

      const initData = (await initRes.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };

      if (!initRes.ok || !initData.status || !initData.data?.authorization_url) {
        return res.status(502).json({
          error: initData.message || 'Unable to initialize Paystack checkout.',
        });
      }

      return res.json({
        mode: 'paystack',
        trackingCode,
        reference: paystackRef,
        authorizationUrl: initData.data.authorization_url,
        totalAmount,
      });
    }

    // Sandbox verification flow when PAYSTACK_SECRET_KEY is not set in environment
    const finalized = await finalizePaidOrder(createdOrder.id, appBaseUrl, paystackRef);
    return res.json({
      mode: 'sandbox',
      trackingCode,
      reference: paystackRef,
      paymentStatus: 'PAID',
      order: finalized,
    });
  } catch (error) {
    console.error('POST /api/checkout error:', error);
    res.status(500).json({ error: 'Unable to process checkout. Please try again.' });
  }
});

app.post('/api/checkout/verify', async (req, res) => {
  const schema = z.object({
    reference: z.string().trim().min(4),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Missing payment reference.' });
  }

  try {
    const order = await getOrderByPaystackRef(parsed.data.reference);
    if (!order) {
      return res.status(404).json({ error: 'Order not found for reference.' });
    }

    if (order.paymentStatus === 'PAID') {
      return res.json({ trackingCode: order.trackingCode, order });
    }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return res.status(400).json({ error: 'Paystack verification is not configured.' });
    }

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(parsed.data.reference)}`,
      {
        headers: { Authorization: `Bearer ${paystackSecret}` },
      }
    );
    const verifyData = (await verifyRes.json()) as {
      status?: boolean;
      data?: { status?: string; amount?: number; reference?: string };
    };

    if (
      !verifyRes.ok ||
      !verifyData.status ||
      verifyData.data?.status !== 'success' ||
      Number(verifyData.data?.amount) !== order.totalAmount
    ) {
      return res.status(400).json({ error: 'Payment verification did not succeed.' });
    }

    const finalized = await finalizePaidOrder(
      order.id,
      getAppBaseUrl(req),
      verifyData.data.reference
    );
    return res.json({ trackingCode: order.trackingCode, order: finalized });
  } catch (error) {
    console.error('POST /api/checkout/verify error:', error);
    res.status(500).json({ error: 'Unable to verify payment.' });
  }
});

app.post('/api/webhooks/paystack', async (req, res) => {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackSecret) {
    return res.status(503).json({ error: 'Paystack webhook secret not configured.' });
  }

  const signature = req.headers['x-paystack-signature'];
  const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;

  if (typeof signature !== 'string' || !rawBody) {
    return res.status(401).json({ error: 'Missing Paystack signature.' });
  }

  const expectedHash = crypto
    .createHmac('sha512', paystackSecret)
    .update(rawBody)
    .digest('hex');

  const sigBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expectedHash, 'utf8');
  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    return res.status(401).json({ error: 'Invalid Paystack signature.' });
  }

  try {
    const payload = req.body as {
      event?: string;
      data?: { reference?: string; amount?: number };
    };
    if (payload.event === 'charge.success' && payload.data?.reference) {
      const order = await getOrderByPaystackRef(payload.data.reference);
      if (order && Number(payload.data.amount) === order.totalAmount) {
        await finalizePaidOrder(order.id, getAppBaseUrl(req), payload.data.reference);
      }
    }
    res.json({ received: true });
  } catch (error) {
    console.error('Paystack webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed.' });
  }
});

// ---------- PUBLIC ORDER TRACKING ----------
app.get('/api/orders/:trackingCode', async (req, res) => {
  try {
    const order = await getOrderByTrackingCode(req.params.trackingCode);
    if (!order) {
      return res.status(404).json({ error: 'Order tracking code not found.' });
    }

    const contact = typeof req.query.contact === 'string' ? req.query.contact.trim() : '';
    if (contact) {
      const normalizedContact = contact.toLowerCase();
      const emailMatch = order.customerEmail.toLowerCase() === normalizedContact;
      const contactDigits = contact.replace(/\D/g, '');
      const phoneDigits = order.customerPhone.replace(/\D/g, '');
      const phoneMatch =
        contactDigits.length >= 6 && phoneDigits.endsWith(contactDigits.slice(-6));

      if (!emailMatch && !phoneMatch) {
        return res.status(404).json({
          error: 'No order found matching that tracking code and email or phone.',
        });
      }
    }

    res.json({ order });
  } catch (error) {
    console.error('GET /api/orders/:trackingCode error:', error);
    res.status(500).json({ error: 'Unable to retrieve tracking timeline.' });
  }
});

// ---------- PROTECTED OWNER DASHBOARD ROUTES (/api/odd/*) ----------
app.use('/api/admin', (_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.get('/api/odd/session', requireAdmin, (req: AuthRequest, res) => {
  res.json({
    authenticated: true,
    user: req.dbUser,
  });
});

app.get('/api/odd/overview', requireAdmin, async (_req, res) => {
  try {
    const stats = await getAdminOverviewStats();
    res.json({ stats });
  } catch (error) {
    console.error('GET /api/odd/overview error:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

app.get('/api/odd/orders', requireAdmin, async (req, res) => {
  try {
    const allOrders = await listAllOrders();
    const statusGroup =
      typeof req.query.statusGroup === 'string' ? req.query.statusGroup : 'ALL';

    const filtered = allOrders.filter((ord) => {
      if (statusGroup === 'NEW') return ord.currentStatus === 'ORDER_CONFIRMED';
      if (statusGroup === 'PREPARING') return ord.currentStatus === 'QUALITY_CHECK_PREP';
      if (statusGroup === 'DISPATCHED') {
        return (
          ord.currentStatus === 'DISPATCHED' ||
          ord.currentStatus === 'IN_TRANSIT' ||
          ord.currentStatus === 'OUT_FOR_DELIVERY'
        );
      }
      if (statusGroup === 'DELIVERED') return ord.currentStatus === 'DELIVERED';
      return true;
    });

    res.json({ orders: filtered });
  } catch (error) {
    console.error('GET /api/admin/orders error:', error);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

const statusUpdateSchema = z.object({
  status: z.enum(
    ORDER_STAGES.map((s) => s.key) as [
      (typeof ORDER_STAGES)[number]['key'],
      ...(typeof ORDER_STAGES)[number]['key'][]
    ]
  ),
  courierName: z.string().trim().max(120).optional().nullable(),
  courierPhone: z.string().trim().max(40).optional().nullable(),
  waybillNumber: z.string().trim().max(100).optional().nullable(),
  estimatedDelivery: z.string().trim().max(80).optional().nullable(),
  note: z.string().trim().min(3).max(500),
});

app.patch('/api/odd/orders/:id/status', requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }

  const parsed = statusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid fulfillment update payload.',
      issues: parsed.error.issues,
    });
  }

  try {
    const existing = await getOrderById(orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const body = parsed.data;
    const courierName =
      body.courierName !== undefined ? body.courierName || null : existing.courierName;
    const courierPhone =
      body.courierPhone !== undefined ? body.courierPhone || null : existing.courierPhone;
    const waybillNumber =
      body.waybillNumber !== undefined
        ? body.waybillNumber || null
        : existing.waybillNumber;
    const estimatedDelivery =
      body.estimatedDelivery !== undefined
        ? body.estimatedDelivery || null
        : existing.estimatedDelivery;

    const notifiedChannels = await dispatchOrderNotifications({
      trackingCode: existing.trackingCode,
      customerName: existing.customerName,
      customerEmail: existing.customerEmail,
      customerPhone: existing.customerPhone,
      totalAmount: existing.totalAmount,
      status: body.status,
      note: body.note,
      courierName,
      courierPhone,
      waybillNumber,
      estimatedDelivery,
      appBaseUrl: getAppBaseUrl(req),
    });

    await recordOrderStatusEvent({
      orderId,
      status: body.status,
      note: body.note,
      notifiedChannels,
      courierName,
      courierPhone,
      waybillNumber,
      estimatedDelivery,
    });

    const updated = await getOrderById(orderId);
    res.json({
      order: updated,
      notifiedChannels,
    });
  } catch (error) {
    console.error('PATCH /api/admin/orders/:id/status error:', error);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

// ---------- ADMIN PRODUCT & VARIANT MANAGER ----------
const variantInputSchema = z.object({
  length: z.string().trim().min(1).max(20),
  laceType: z.string().trim().min(1).max(40),
  density: z.string().trim().min(1).max(30),
  price: z.number().int().min(100),
  stockCount: z.number().int().min(0),
});

const isSafeProductImage = (value: string) => {
  if (value.startsWith('/src/assets/')) return true;
  if (/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const productInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  subtitle: z.string().trim().min(2).max(240),
  description: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(80),
  texture: z.string().trim().min(2).max(80),
  origin: z.string().trim().min(2).max(180).default('100% Unprocessed Raw Virgin Donor Hair'),
  images: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .refine(isSafeProductImage, 'Invalid or unsupported product image format.')
    )
    .min(1)
    .max(8),
  featured: z.boolean().default(false),
  variants: z.array(variantInputSchema).min(1),
});

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

app.get('/api/odd/products', requireAdmin, async (_req, res) => {
  try {
    const items = await listProductsWithVariants();
    res.json({ products: items });
  } catch (error) {
    console.error('GET /api/odd/products error:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

app.post('/api/odd/products', requireAdmin, async (req, res) => {
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid product details.',
      issues: parsed.error.issues,
    });
  }

  const data = parsed.data;
  const slug = data.slug ? slugify(data.slug) : `${slugify(data.name)}-${Date.now().toString().slice(-4)}`;

  try {
    const [created] = await db
      .insert(products)
      .values({
        name: data.name,
        slug,
        subtitle: data.subtitle,
        description: data.description,
        category: data.category,
        texture: data.texture,
        origin: data.origin,
        images: data.images,
        featured: data.featured,
      })
      .returning();

    await db.insert(productVariants).values(
      data.variants.map((v) => ({
        productId: created.id,
        length: v.length,
        laceType: v.laceType,
        density: v.density,
        price: v.price,
        stockCount: v.stockCount,
      }))
    );

    const full = await getProductBySlug(created.slug);
    res.status(201).json({ product: full });
  } catch (error) {
    console.error('POST /api/admin/products error:', error);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

app.put('/api/odd/products/:id', requireAdmin, async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid product update details.',
      issues: parsed.error.issues,
    });
  }

  const data = parsed.data;
  try {
    const [updated] = await db
      .update(products)
      .set({
        name: data.name,
        subtitle: data.subtitle,
        description: data.description,
        category: data.category,
        texture: data.texture,
        origin: data.origin,
        images: data.images,
        featured: data.featured,
      })
      .where(eq(products.id, productId))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await db.delete(productVariants).where(eq(productVariants.productId, productId));
    await db.insert(productVariants).values(
      data.variants.map((v) => ({
        productId,
        length: v.length,
        laceType: v.laceType,
        density: v.density,
        price: v.price,
        stockCount: v.stockCount,
      }))
    );

    const full = await getProductBySlug(updated.slug);
    res.json({ product: full });
  } catch (error) {
    console.error('PUT /api/admin/products/:id error:', error);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.patch('/api/odd/variants/:variantId/stock', requireAdmin, async (req, res) => {
  const variantId = Number(req.params.variantId);
  if (!Number.isInteger(variantId) || variantId <= 0) {
    return res.status(400).json({ error: 'Invalid variant ID.' });
  }

  const schema = z.object({
    stockCount: z.number().int().min(0).max(10000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Stock quantity must be a whole number >= 0.' });
  }

  try {
    const [updated] = await db
      .update(productVariants)
      .set({ stockCount: parsed.data.stockCount })
      .where(eq(productVariants.id, variantId))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Product variant not found.' });
    }

    res.json({ variant: updated });
  } catch (error) {
    console.error('PATCH /api/odd/variants/:variantId/stock error:', error);
    res.status(500).json({ error: 'Failed to update stock count.' });
  }
});

app.delete('/api/odd/products/:id', requireAdmin, async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  try {
    const deleted = await db
      .delete(products)
      .where(eq(products.id, productId))
      .returning();
    if (!deleted.length) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/admin/products/:id error:', error);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// ---------- VITE / STATIC FRONTEND SERVING ----------
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${BRAND_CONFIG.name} server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
