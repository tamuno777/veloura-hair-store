import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  orders,
  orderItems,
  orderStatusEvents,
  products,
  productVariants,
  type NotificationDeliveryRecord,
} from './schema.ts';

export async function listProductsWithVariants() {
  try {
    return await db.query.products.findMany({
      with: {
        variants: {
          orderBy: (v, { asc: ascFn }) => [ascFn(v.price)],
        },
      },
      orderBy: [desc(products.featured), desc(products.createdAt)],
    });
  } catch (error) {
    console.error('Database query listProductsWithVariants failed:', error);
    throw new Error('Failed to load catalog products.', { cause: error });
  }
}

export async function getProductBySlug(slug: string) {
  try {
    return await db.query.products.findFirst({
      where: eq(products.slug, slug),
      with: {
        variants: {
          orderBy: (v, { asc: ascFn }) => [ascFn(v.price)],
        },
      },
    });
  } catch (error) {
    console.error('Database query getProductBySlug failed:', error);
    throw new Error('Failed to load product details.', { cause: error });
  }
}

export async function getOrderByTrackingCode(trackingCode: string) {
  try {
    return await db.query.orders.findFirst({
      where: eq(orders.trackingCode, trackingCode.trim().toUpperCase()),
      with: {
        items: true,
        events: {
          orderBy: (e, { asc: ascFn }) => [ascFn(e.createdAt)],
        },
      },
    });
  } catch (error) {
    console.error('Database query getOrderByTrackingCode failed:', error);
    throw new Error('Failed to retrieve order tracking information.', {
      cause: error,
    });
  }
}

export async function getOrderById(id: number) {
  try {
    return await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        items: true,
        events: {
          orderBy: (e, { asc: ascFn }) => [ascFn(e.createdAt)],
        },
      },
    });
  } catch (error) {
    console.error('Database query getOrderById failed:', error);
    throw new Error('Failed to load order record.', { cause: error });
  }
}

export async function getOrderByPaystackRef(ref: string) {
  try {
    return await db.query.orders.findFirst({
      where: eq(orders.paystackRef, ref),
      with: {
        items: true,
        events: {
          orderBy: (e, { asc: ascFn }) => [ascFn(e.createdAt)],
        },
      },
    });
  } catch (error) {
    console.error('Database query getOrderByPaystackRef failed:', error);
    throw new Error('Failed to look up payment reference.', { cause: error });
  }
}

export async function listAllOrders() {
  try {
    return await db.query.orders.findMany({
      with: {
        items: true,
        events: {
          orderBy: (e, { desc: descFn }) => [descFn(e.createdAt)],
        },
      },
      orderBy: [desc(orders.createdAt)],
    });
  } catch (error) {
    console.error('Database query listAllOrders failed:', error);
    throw new Error('Failed to load store orders.', { cause: error });
  }
}

export async function getAdminOverviewStats() {
  try {
    const allOrders = await db.select().from(orders);
    let totalRevenue = 0;
    let activeToProcess = 0;
    let dispatchedCount = 0;
    let deliveredCount = 0;

    for (const ord of allOrders) {
      if (ord.paymentStatus === 'PAID') {
        totalRevenue += ord.totalAmount;
      }
      if (
        ord.currentStatus === 'ORDER_CONFIRMED' ||
        ord.currentStatus === 'QUALITY_CHECK_PREP'
      ) {
        activeToProcess += 1;
      } else if (
        ord.currentStatus === 'DISPATCHED' ||
        ord.currentStatus === 'IN_TRANSIT' ||
        ord.currentStatus === 'OUT_FOR_DELIVERY'
      ) {
        dispatchedCount += 1;
      } else if (ord.currentStatus === 'DELIVERED') {
        deliveredCount += 1;
      }
    }

    return {
      totalRevenue,
      activeToProcess,
      dispatchedCount,
      deliveredCount,
      totalOrders: allOrders.length,
    };
  } catch (error) {
    console.error('Database query getAdminOverviewStats failed:', error);
    throw new Error('Failed to compute dashboard metrics.', { cause: error });
  }
}

export async function recordOrderStatusEvent(params: {
  orderId: number;
  status: string;
  note: string;
  notifiedChannels: NotificationDeliveryRecord[];
  courierName?: string | null;
  courierPhone?: string | null;
  waybillNumber?: string | null;
  estimatedDelivery?: string | null;
}) {
  try {
    const [updatedOrder] = await db
      .update(orders)
      .set({
        currentStatus: params.status,
        ...(params.courierName !== undefined
          ? { courierName: params.courierName }
          : {}),
        ...(params.courierPhone !== undefined
          ? { courierPhone: params.courierPhone }
          : {}),
        ...(params.waybillNumber !== undefined
          ? { waybillNumber: params.waybillNumber }
          : {}),
        ...(params.estimatedDelivery !== undefined
          ? { estimatedDelivery: params.estimatedDelivery }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, params.orderId))
      .returning();

    const [event] = await db
      .insert(orderStatusEvents)
      .values({
        orderId: params.orderId,
        status: params.status,
        note: params.note,
        notifiedChannels: params.notifiedChannels,
      })
      .returning();

    return { updatedOrder, event };
  } catch (error) {
    console.error('Database recordOrderStatusEvent failed:', error);
    throw new Error('Failed to record order status update.', { cause: error });
  }
}

export async function decrementVariantStock(variantId: number, qty: number) {
  try {
    await db
      .update(productVariants)
      .set({
        stockCount: sql`GREATEST(0, ${productVariants.stockCount} - ${qty})`,
      })
      .where(eq(productVariants.id, variantId));
  } catch (error) {
    console.error('Database decrementVariantStock failed:', error);
  }
}

export { asc, desc, eq, orders, orderItems, orderStatusEvents, products, productVariants };
