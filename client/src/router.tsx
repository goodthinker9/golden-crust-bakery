import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { RoleRoute } from '@/components/auth/RoleRoute';

import HomePage          from '@/pages/HomePage';
import MenuPage          from '@/pages/MenuPage';
import MenuItemPage      from '@/pages/MenuItemPage';
import CakesPage         from '@/pages/CakesPage';
import CakeItemPage      from '@/pages/CakeItemPage';
import CoffeePage        from '@/pages/CoffeePage';
import LocationsPage     from '@/pages/LocationsPage';
import LocationItemPage  from '@/pages/LocationItemPage';
import JournalPage       from '@/pages/JournalPage';
import JournalPostPage   from '@/pages/JournalPostPage';
import OrderPage         from '@/pages/OrderPage';
import AboutPage         from '@/pages/AboutPage';
import ContactPage       from '@/pages/ContactPage';
import LoginPage         from '@/pages/LoginPage';
import RegisterPage      from '@/pages/RegisterPage';
import AccountPage       from '@/pages/AccountPage';
import AdminDashboard    from '@/pages/admin/AdminDashboard';
import NotFoundPage      from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true,                     element: <HomePage /> },
      { path: 'menu',                    element: <MenuPage /> },
      { path: 'menu/:slug',              element: <MenuItemPage /> },
      { path: 'cakes',                   element: <CakesPage /> },
      { path: 'cakes/:slug',             element: <CakeItemPage /> },
      { path: 'coffee',                  element: <CoffeePage /> },
      { path: 'locations',               element: <LocationsPage /> },
      { path: 'locations/:slug',         element: <LocationItemPage /> },
      { path: 'journal',                 element: <JournalPage /> },
      { path: 'journal/:slug',           element: <JournalPostPage /> },
      { path: 'order',                   element: <OrderPage /> },
      { path: 'about',                   element: <AboutPage /> },
      { path: 'contact',                 element: <ContactPage /> },
      { path: 'login',                   element: <LoginPage /> },
      { path: 'register',                element: <RegisterPage /> },

      // Protected: requires auth
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'account', element: <AccountPage /> },
        ],
      },

      // Admin: requires super_admin or branch_manager
      {
        path: 'admin',
        element: <ProtectedRoute />,
        children: [
          {
            element: <RoleRoute allowedRoles={['super_admin', 'branch_manager']} />,
            children: [
              { index: true, element: <AdminDashboard /> },
            ],
          },
        ],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
