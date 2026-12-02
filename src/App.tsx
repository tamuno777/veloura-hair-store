import React from 'react';
import { CartDrawer } from './components/storefront/CartDrawer.tsx';
import { Footer } from './components/storefront/Footer.tsx';
import { Navbar } from './components/storefront/Navbar.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { RouterProvider, useRouter } from './context/RouterContext.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { TrackDetailPage } from './pages/TrackDetailPage.tsx';
import { TrackPortalPage } from './pages/TrackPortalPage.tsx';

function AppRoutes() {
  const { pathname } = useRouter();
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  if (cleanPath === '/') {
    return <HomePage />;
  }
  if (cleanPath === '/shop') {
    return <ShopPage />;
  }
  if (cleanPath.startsWith('/shop/')) {
    const slug = decodeURIComponent(cleanPath.slice('/shop/'.length));
    return <ProductDetailPage slug={slug} />;
  }
  if (cleanPath === '/checkout') {
    return <CheckoutPage />;
  }
  if (cleanPath === '/track') {
    return <TrackPortalPage />;
  }
  if (cleanPath.startsWith('/track/')) {
    const code = decodeURIComponent(cleanPath.slice('/track/'.length));
    return <TrackDetailPage code={code} />;
  }

  // Hidden owner dashboard moved exclusively to /odd/*
  if (cleanPath === '/odd' || cleanPath === '/odd/orders') {
    return <AdminDashboardPage initialTab="orders" />;
  }
  if (cleanPath === '/odd/products') {
    return <AdminDashboardPage initialTab="products" />;
  }

  // Explicitly block /admin and any unknown route with 404
  return <NotFoundPage />;
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1613]">
            <Navbar />
            <div className="flex-1">
              <AppRoutes />
            </div>
            <Footer />
            <CartDrawer />
          </div>
        </CartProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
