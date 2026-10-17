import { useLocation } from "react-router-dom"
import { Outlet } from "react-router-dom"

import { AppSidebar } from "@/components/shared/AppSidebar"
import UserBadge from "@/components/shared/UserBadge"

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

/** The header used to be hardcoded to "Dashboard" on every screen. */
const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/billing": "Billing",
  "/dashboard/purchase": "Purchase / Stock In",
  "/dashboard/inventory": "Medicines",
  "/dashboard/expiry": "Expiry Tracking",
  "/dashboard/stock": "Stock",
  "/dashboard/prescriptions": "Prescriptions",
  "/dashboard/returns": "Returns & Controlled Register",
  "/dashboard/customers": "Patients",
  "/dashboard/khata": "Khata",
  "/dashboard/sales": "Sales",
  "/dashboard/analytics": "Analytics",
  "/dashboard/expenses": "Expenses",
  "/dashboard/staff": "Staff",
  "/dashboard/settings": "Settings",
  "/dashboard/license": "Licence",
  "/dashboard/subscription": "Subscription",
}

export default function DashboardLayout() {
  const location = useLocation()
  const title =
    TITLES[location.pathname] ??
    (location.pathname.startsWith("/dashboard/")
      ? "Dashboard"
      : "Sajilo Pharmacy")

  return (
    <SidebarProvider defaultOpen>
      <AppSidebar />

      <SidebarInset>
        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>

          {/* RIGHT SIDE USER BADGE */}
          <UserBadge />
        </header>

        <main className="flex-1 p-5">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}