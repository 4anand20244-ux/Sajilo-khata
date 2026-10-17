import { createBrowserRouter } from "react-router-dom"

import AppLayout from "@/layout/AppLayout"
import DashboardLayout from "@/layout/DashboardLayout"
import AdminLayout from "@/layout/AdminLayout"
import LoginPage from "@/pages/auth/Loginpage"
import RegisterPage from "@/pages/auth/RegisterPage"
import DashboardPage from "@/pages/dashboard/DashboardPage"
import ExpensePage from "@/pages/ExpensePage"
import HomePage from "@/pages/HomePage"
import KhataPage from "@/pages/KhataPage"
import SalesPage from "@/pages/SalesPage"

import AnalyticsPage from "@/pages/AnalyticsPage"
import BillingPage from "@/pages/BillingPage"
import CustomersPage from "@/pages/CustomersPage"
import ExpiryPage from "@/pages/ExpiryPage"
import PrescriptionsPage from "@/pages/PrescriptionsPage"
import ReturnsPage from "@/pages/ReturnsPage"
import LicensePage from "@/pages/LicensePage"
import { IS_OFFLINE_BUILD } from "@/lib/server"
import InventoryPage from "@/pages/InventoryPage"
import StockPage from "@/pages/StockPage"
import PurchasePage from "@/pages/PurchasePage"
import SettingsPage from "@/pages/SettingsPage"
import TrialExpiredPage from "@/pages/TrialExpiredPage"
import ProtectedRoute from "./ProtectedRoute"
import ProtectedAdminRoute from "./ProtectedAdminRoute"
import PublicRoute from "./PublicRoute"
import PaymentVerifyPage from "@/pages/PaymentVerifyPage";
import SubscriptionPage from "@/pages/SubscriptionPage"
import AdminLoginPage from "@/pages/admin/AdminLoginPage"
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage"
import AdminShopsPage from "@/pages/admin/AdminShopsPage"
import AdminUsersPage from "@/pages/admin/AdminUsersPage"
import AdminPaymentsPage from "@/pages/admin/AdminPaymentsPage"

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <HomePage /> },

      {
        path: "/login",
        element: (
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        ),
      },
      {
        path: "/register",
        element: (
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        ),
      },
      { path: "/trial-expired", element: <TrialExpiredPage /> },
      // Khalti verification has no meaning in the offline .exe.
      ...(IS_OFFLINE_BUILD ? [] : [{ path: "/payment/verify", element: <PaymentVerifyPage /> }]),
    ],
  },

  // Admin routes — SaaS operator panel. Never shipped in the offline .exe:
  // there is no server, no payments and no staff to administer there.
  ...(IS_OFFLINE_BUILD
    ? []
    : [
        { path: "/admin/login", element: <AdminLoginPage /> },
        {
          element: (
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          ),
          children: [
            { path: "/admin", element: <AdminDashboardPage /> },
            { path: "/admin/shops", element: <AdminShopsPage /> },
            { path: "/admin/users", element: <AdminUsersPage /> },
            { path: "/admin/payments", element: <AdminPaymentsPage /> },
          ],
        },
      ]),

  // Dashboard routes
  {
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/dashboard/inventory", element: <InventoryPage /> },
      { path: "/dashboard/purchase", element: <PurchasePage /> },
      { path: "/dashboard/expiry", element: <ExpiryPage /> },
      { path: "/dashboard/stock", element: <StockPage /> },
      { path: "/dashboard/prescriptions", element: <PrescriptionsPage /> },
      { path: "/dashboard/returns", element: <ReturnsPage /> },

      { path: "/dashboard/billing", element: <BillingPage /> },
      { path: "/dashboard/sales", element: <SalesPage /> },
      { path: "/dashboard/customers", element: <CustomersPage /> },
      { path: "/dashboard/analytics", element: <AnalyticsPage /> },
      { path: "/dashboard/settings", element: <SettingsPage /> },
      { path: "/dashboard/khata", element: <KhataPage /> },
      { path: "/dashboard/expenses", element: <ExpensePage /> },
      // Offline .exe: no Khalti subscription — the licence screen replaces it.
      ...(IS_OFFLINE_BUILD
        ? [{ path: "/dashboard/license", element: <LicensePage /> }]
        : [{ path: "/dashboard/subscription", element: <SubscriptionPage /> }]),
    ],
  },
])
