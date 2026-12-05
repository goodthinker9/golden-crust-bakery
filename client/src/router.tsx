import { lazy, Suspense, ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { AdminShell } from '@/components/admin/AdminShell';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { RoleRoute } from '@/components/auth/RoleRoute';

// Lazy-load all pages for code splitting
const HomePage         = lazy(() => import('@/pages/HomePage'));
const MenuPage         = lazy(() => import('@/pages/MenuPage'));
const MenuItemPage     = lazy(() => import('@/pages/MenuItemPage'));
const CakesPage        = lazy(() => import('@/pages/CakesPage'));
const CakeItemPage     = lazy(() => import('@/pages/CakeItemPage'));
const CoffeePage       = lazy(() => import('@/pages/CoffeePage'));
const CoffeeItemPage   = lazy(() => import('@/pages/CoffeeItemPage'));
const LocationsPage    = lazy(() => import('@/pages/LocationsPage'));
const LocationItemPage = lazy(() => import('@/pages/LocationItemPage'));
const JournalPage      = lazy(() => import('@/pages/JournalPage'));
const JournalPostPage  = lazy(() => import('@/pages/JournalPostPage'));
const OrderPage              = lazy(() => import('@/pages/OrderPage'));
const OrderConfirmationPage  = lazy(() => import('@/pages/OrderConfirmationPage'));
const AboutPage        = lazy(() => import('@/pages/AboutPage'));
const ContactPage      = lazy(() => import('@/pages/ContactPage'));
const LoginPage        = lazy(() => import('@/pages/LoginPage'));
const RegisterPage     = lazy(() => import('@/pages/RegisterPage'));
const AccountPage      = lazy(() => import('@/pages/AccountPage'));

// Admin (Phase 4)
const AdminDashboard   = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminOrders      = lazy(() => import('@/pages/admin/AdminOrders'));
const AdminInventory   = lazy(() => import('@/pages/admin/AdminInventory'));
const AdminProducts    = lazy(() => import('@/pages/admin/AdminProducts'));
const AdminCategories  = lazy(() => import('@/pages/admin/AdminCategories'));
const AdminBranches    = lazy(() => import('@/pages/admin/AdminBranches'));
const AdminTeam        = lazy(() => import('@/pages/admin/AdminTeam'));
const AdminModeration  = lazy(() => import('@/pages/admin/AdminModeration'));
const AdminReports     = lazy(() => import('@/pages/admin/AdminReports'));
const AdminAudit       = lazy(() => import('@/pages/admin/AdminAudit'));

const NotFoundPage     = lazy(() => import('@/pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="min-h-[60dvh] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" aria-label="Loading" />
    </div>
  );
}

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true,                      element: withSuspense(<HomePage />) },
      { path: 'menu',                     element: withSuspense(<MenuPage />) },
      { path: 'menu/:slug',               element: withSuspense(<MenuItemPage />) },
      { path: 'cakes',                    element: withSuspense(<CakesPage />) },
      { path: 'cakes/:slug',              element: withSuspense(<CakeItemPage />) },
      { path: 'coffee',                   element: withSuspense(<CoffeePage />) },
      { path: 'coffee/:slug',             element: withSuspense(<CoffeeItemPage />) },
      { path: 'locations',                element: withSuspense(<LocationsPage />) },
      { path: 'locations/:slug',          element: withSuspense(<LocationItemPage />) },
      { path: 'journal',                  element: withSuspense(<JournalPage />) },
      { path: 'journal/:slug',            element: withSuspense(<JournalPostPage />) },
      { path: 'order',                    element: withSuspense(<OrderPage />) },
      { path: 'order/confirmation/:id',   element: withSuspense(<OrderConfirmationPage />) },
      { path: 'about',                    element: withSuspense(<AboutPage />) },
      { path: 'contact',                  element: withSuspense(<ContactPage />) },
      { path: 'login',                    element: withSuspense(<LoginPage />) },
      { path: 'register',                 element: withSuspense(<RegisterPage />) },

      // Protected: requires auth
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'account', element: withSuspense(<AccountPage />) },
        ],
      },

      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },

  // Admin has its own chrome (sidebar + top bar), not the public Navbar/Footer.
  {
    path: '/admin',
    element: <ProtectedRoute />,
    children: [
      {
        element: (
          <RoleRoute
            allowedRoles={['super_admin', 'branch_manager', 'staff']}
            redirectTo="/account"
          />
        ),
        children: [
          {
            element: <AdminShell />,
            children: [
              { index: true,             element: withSuspense(<AdminDashboard />) },
              { path: 'orders',          element: withSuspense(<AdminOrders />) },
              { path: 'inventory',       element: withSuspense(<AdminInventory />) },
              { path: 'products',        element: withSuspense(<AdminProducts />) },
              { path: 'categories',      element: withSuspense(<AdminCategories />) },
              { path: 'branches',        element: withSuspense(<AdminBranches />) },
              { path: 'team',            element: withSuspense(<AdminTeam />) },
              { path: 'moderation',      element: withSuspense(<AdminModeration />) },
              { path: 'reports',         element: withSuspense(<AdminReports />) },
              { path: 'audit',           element: withSuspense(<AdminAudit />) },
              { path: '*',               element: withSuspense(<NotFoundPage />) },
            ],
          },
        ],
      },
    ],
  },
]);
