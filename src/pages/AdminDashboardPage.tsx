import React, { useCallback, useEffect, useState } from 'react';
import { LogOut, Package, ShieldAlert } from 'lucide-react';
import { FulfillmentDrawer } from '../components/admin/FulfillmentDrawer.tsx';
import { ProductManager } from '../components/admin/ProductManager.tsx';
import { BRAND_CONFIG, getStageConfig } from '../config/brand.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { cn, formatDateTime, formatPrice } from '../lib/utils.ts';
import type { AdminOverviewStats, Order, Product } from '../types/store.ts';

export function AdminDashboardPage({
  initialTab = 'orders',
}: {
  initialTab?: 'orders' | 'products';
}) {
  const { user, idToken, loading: authLoading, signInWithGoogle, signOut, getFreshToken } =
    useAuth();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<'orders' | 'products'>(initialTab);
  const [statusGroup, setStatusGroup] = useState<string>('ALL');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [adminError, setAdminError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAdminData = useCallback(async () => {
    if (!idToken) return;
    setDataLoading(true);
    setAdminError(null);

    try {
      const headers = { Authorization: `Bearer ${idToken}` };
      const [overviewRes, ordersRes, productsRes] = await Promise.all([
        fetch('/api/odd/overview', { headers }),
        fetch(`/api/odd/orders?statusGroup=${encodeURIComponent(statusGroup)}`, {
          headers,
        }),
        fetch('/api/odd/products', { headers }),
      ]);

      if (overviewRes.status === 403 || ordersRes.status === 403) {
        setAdminError(
          `Signed in as ${user?.email}, which does not hold store owner privileges.`
        );
        return;
      }

      if (!overviewRes.ok || !ordersRes.ok || !productsRes.ok) {
        throw new Error('Unable to load atelier dashboard.');
      }

      const [ovData, ordData, prodData] = await Promise.all([
        overviewRes.json() as Promise<{ stats: AdminOverviewStats }>,
        ordersRes.json() as Promise<{ orders: Order[] }>,
        productsRes.json() as Promise<{ products: Product[] }>,
      ]);

      setStats(ovData.stats);
      setOrders(ordData.orders);
      setProducts(prodData.products);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Dashboard load error.');
    } finally {
      setDataLoading(false);
    }
  }, [idToken, statusGroup, user?.email]);

  useEffect(() => {
    if (idToken) {
      loadAdminData();
    }
  }, [idToken, loadAdminData]);

  const handleOrderUpdated = (updated: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setSelectedOrder(updated);
    loadAdminData();
  };

  if (authLoading) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="text-sm text-[#6E6259]">Verifying atelier session...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-6 py-24">
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-8 sm:p-10 text-center space-y-6">
          <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52]">
            {BRAND_CONFIG.name} Atelier
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1C1613]">
            Brand Owner Console
          </h1>
          <p className="text-sm text-[#6E6259] leading-relaxed">
            Sign in with your store owner Google account to manage luxury hair inventory, update order milestones, and dispatch buyer alerts.
          </p>

          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="w-full py-3.5 px-6 bg-[#1C1613] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C52] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </main>
    );
  }

  if (adminError) {
    return (
      <main className="max-w-lg mx-auto px-6 py-24">
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-8 text-center space-y-5">
          <ShieldAlert className="w-8 h-8 text-[#B87D3B] mx-auto" aria-hidden="true" />
          <h1 className="font-display text-3xl text-[#1C1613]">Access Restricted</h1>
          <p className="text-sm text-[#6E6259]">{adminError}</p>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1C1613] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 sm:px-8 py-10 sm:py-14 space-y-10">
      {/* Admin Header */}
      <div className="pb-6 border-b border-[#E3D8CA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A67C52] mb-1.5">
            Atelier Operations · {user.email}
          </p>
          <h1 className="font-display text-4xl font-medium text-[#1C1613]">
            Order Fulfillment &amp; Catalog
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex border border-[#E3D8CA] bg-[#F2ECE4] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('orders');
                navigate('/odd');
              }}
              className={cn(
                'px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                tab === 'orders'
                  ? 'bg-[#1C1613] text-[#FAF7F2]'
                  : 'text-[#6E6259] hover:text-[#1C1613]'
              )}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('products');
                navigate('/odd/products');
              }}
              className={cn(
                'px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                tab === 'products'
                  ? 'bg-[#1C1613] text-[#FAF7F2]'
                  : 'text-[#6E6259] hover:text-[#1C1613]'
              )}
            >
              Products &amp; Inventory
            </button>
          </div>

          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-[#E3D8CA] text-xs text-[#6E6259] hover:text-[#1C1613] hover:border-[#1C1613] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-6">
          <p className="text-xs uppercase tracking-wider text-[#6E6259]">
            Total Revenue
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#1C1613]">
            {stats ? formatPrice(stats.totalRevenue) : '—'}
          </p>
        </div>
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-6">
          <p className="text-xs uppercase tracking-wider text-[#6E6259]">
            Active to Process
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#B87D3B]">
            {stats ? stats.activeToProcess : '—'}
          </p>
        </div>
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-6">
          <p className="text-xs uppercase tracking-wider text-[#6E6259]">
            Dispatched / Transit
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#1C1613]">
            {stats ? stats.dispatchedCount : '—'}
          </p>
        </div>
        <div className="bg-[#F2ECE4] border border-[#E3D8CA] p-6">
          <p className="text-xs uppercase tracking-wider text-[#6E6259]">
            Delivered Orders
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#3D6B52]">
            {stats ? stats.deliveredCount : '—'}
          </p>
        </div>
      </section>

      {tab === 'orders' ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: 'All Orders' },
                { key: 'NEW', label: 'New' },
                { key: 'PREPARING', label: 'Preparing' },
                { key: 'DISPATCHED', label: 'Dispatched' },
                { key: 'DELIVERED', label: 'Delivered' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusGroup(f.key)}
                  className={cn(
                    'px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                    statusGroup === f.key
                      ? 'bg-[#1C1613] text-[#FAF7F2]'
                      : 'bg-[#F2ECE4] text-[#6E6259] hover:text-[#1C1613]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs tabular-nums text-[#6E6259]">
              {dataLoading ? 'Refreshing...' : `${orders.length} orders`}
            </span>
          </div>

          <div className="overflow-x-auto border border-[#E3D8CA] bg-[#FAF7F2]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E3D8CA] bg-[#F2ECE4] text-[11px] uppercase tracking-wider text-[#6E6259]">
                  <th className="py-3.5 px-4 font-medium">Tracking Code</th>
                  <th className="py-3.5 px-4 font-medium">Customer</th>
                  <th className="py-3.5 px-4 font-medium">Pieces</th>
                  <th className="py-3.5 px-4 font-medium">Stage</th>
                  <th className="py-3.5 px-4 font-medium">Total</th>
                  <th className="py-3.5 px-4 font-medium">Placed</th>
                  <th className="py-3.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3D8CA] text-sm">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-[#6E6259]">
                      <Package className="w-6 h-6 mx-auto mb-2 opacity-50" />
                      No orders in this fulfillment filter.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => {
                    const st = getStageConfig(ord.currentStatus);
                    const isDone = ord.currentStatus === 'DELIVERED';
                    return (
                      <tr
                        key={ord.id}
                        onClick={() => setSelectedOrder(ord)}
                        className="hover:bg-[#F2ECE4]/55 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#1C1613]">
                          {ord.trackingCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#1C1613]">{ord.customerName}</p>
                          <p className="text-xs text-[#6E6259]">
                            {ord.city}, {ord.state}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#6E6259]">
                          {ord.items[0]?.productName || 'Order Item'}
                          {ord.items.length > 1 ? ` +${ord.items.length - 1} more` : ''}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              'text-xs font-medium',
                              isDone ? 'text-[#3D6B52]' : 'text-[#B87D3B]'
                            )}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold tabular-nums text-[#1C1613]">
                          {formatPrice(ord.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#6E6259]">
                          {formatDateTime(ord.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(ord);
                            }}
                            className="px-3.5 py-1.5 bg-[#1C1613] text-[#FAF7F2] text-xs font-medium hover:bg-[#A67C52] transition-colors cursor-pointer"
                          >
                            Fulfill &amp; Notify
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <ProductManager
          products={products}
          getToken={getFreshToken}
          onRefresh={loadAdminData}
        />
      )}

      <FulfillmentDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        getToken={getFreshToken}
        onOrderUpdated={handleOrderUpdated}
      />
    </main>
  );
}
