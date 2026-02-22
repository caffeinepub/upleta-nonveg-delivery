import { RouterProvider, createRouter, createRoute, createRootRoute, Outlet, Navigate } from '@tanstack/react-router';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile, useIsCallerAdmin } from './hooks/useQueries';
import { ThemeProvider } from 'next-themes';
import { Toaster } from './components/ui/sonner';
import { CartProvider } from './contexts/CartContext';
import { Loader2 } from 'lucide-react';

// Import pages
import LoginPage from './pages/LoginPage';
import ProfileSetupPage from './pages/ProfileSetupPage';
import CustomerHome from './pages/customer/CustomerHome';
import MerchantPage from './pages/customer/MerchantPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderHistoryPage from './pages/customer/OrderHistoryPage';
import MerchantDashboard from './pages/merchant/MerchantDashboard';
import ProductsPage from './pages/merchant/ProductsPage';
import MerchantSettingsPage from './pages/merchant/MerchantSettingsPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMerchantsPage from './pages/admin/AdminMerchantsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentFailurePage from './pages/PaymentFailurePage';

const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <CartProvider>
        <AuthGuard>
          <Outlet />
        </AuthGuard>
        <Toaster position="top-center" />
      </CartProvider>
    </ThemeProvider>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { identity, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading, isFetched } = useGetCallerUserProfile();

  if (isInitializing || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!identity) {
    return <LoginPage />;
  }

  const showProfileSetup = !!identity && !profileLoading && isFetched && userProfile === null;

  if (showProfileSetup) {
    return <ProfileSetupPage />;
  }

  return <>{children}</>;
}

// Customer routes
const customerIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: CustomerHome,
});

const merchantPageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/merchant/$merchantId',
  component: MerchantPage,
});

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cart',
  component: CartPage,
});

const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/checkout',
  component: CheckoutPage,
});

const orderHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/orders',
  component: OrderHistoryPage,
});

// Merchant routes
const merchantDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/merchant-dashboard',
  component: MerchantDashboard,
});

const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/products',
  component: ProductsPage,
});

const merchantSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: MerchantSettingsPage,
});

// Admin routes
const adminDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin',
  component: AdminDashboard,
});

const adminMerchantsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/merchants',
  component: AdminMerchantsPage,
});

const adminOrdersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/orders',
  component: AdminOrdersPage,
});

const adminPaymentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/payments',
  component: AdminPaymentsPage,
});

const adminCustomersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/customers',
  component: AdminCustomersPage,
});

// Payment routes
const paymentSuccessRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/payment-success',
  component: PaymentSuccessPage,
});

const paymentFailureRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/payment-failure',
  component: PaymentFailurePage,
});

const routeTree = rootRoute.addChildren([
  customerIndexRoute,
  merchantPageRoute,
  cartRoute,
  checkoutRoute,
  orderHistoryRoute,
  merchantDashboardRoute,
  productsRoute,
  merchantSettingsRoute,
  adminDashboardRoute,
  adminMerchantsRoute,
  adminOrdersRoute,
  adminPaymentsRoute,
  adminCustomersRoute,
  paymentSuccessRoute,
  paymentFailureRoute,
]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
