import { createBrowserRouter } from "react-router-dom"

import AppLayout from "@/layout/AppLayout"
import DashboardLayout from "@/layout/DashboardLayout"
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
import InventoryPage from "@/pages/InventoryPage"
import StockPage from "@/pages/StockPage"
import PurchasePage from "@/pages/PurchasePage"
import SettingsPage from "@/pages/SettingsPage"

import TrialExpiredPage from "@/pages/TrialExpiredPage"
import ProtectedRoute from "./ProtectedRoute"
import PublicRoute from "./PublicRoute"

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
    ],
  },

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
      // The lifetime licence is the only activation screen.
      { path: "/dashboard/license", element: <LicensePage /> },
    ],
  },
])
