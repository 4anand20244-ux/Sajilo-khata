import {
  Controller,
  Get,
  Query,
} from "@nestjs/common";


import { CurrentUser } from "../auth/decorators/current-user.decorator";

import { DashboardService } from "./dashboard.service";
import { DashboardInsightsService } from "./dashboard-insights.service";

@Controller("dashboard")
// @UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly insightsService: DashboardInsightsService,
  ) { }

  // =====================================
  // MAIN STATS
  // =====================================
  @Get("stats")
  stats(
    @CurrentUser()
    user: any,
  ) {
    return this.dashboardService.getStats(
      user.shopId,
    );
  }

  // =====================================
  // SALES CHART
  // =====================================
  @Get("sales-chart")
  salesChart(
    @CurrentUser()
    user: any,
  ) {
    return this.dashboardService.salesChart(
      user.shopId,
    );
  }

  // =====================================
  // TOP PRODUCTS
  // =====================================
  @Get("top-products")
  topProducts(
    @CurrentUser()
    user: any,
  ) {
    return this.dashboardService.topProducts(
      user.shopId,
    );
  }

  // =====================================
  // LOW STOCK
  // =====================================
  @Get("low-stock")
  lowStock(
    @CurrentUser()
    user: any,
  ) {
    return this.dashboardService.lowStock(
      user.shopId,
    );
  }

  // =====================================
  // DUE ANALYTICS
  // =====================================
  @Get("due-analytics")
  dueAnalytics(
    @CurrentUser()
    user: any,
  ) {
    return this.dashboardService.dueAnalytics(
      user.shopId,
    );
  }

  // =====================================
  // RECENT TRANSACTIONS
  // =====================================
  @Get("recent-transactions")
  recentTransactions(@CurrentUser() user: any) {
    return this.dashboardService.recentTransactions(user.shopId);
  }

  // =====================================
  // PAYMENT METHODS
  // =====================================
  @Get("payment-methods")
  paymentMethods(@CurrentUser() user: any) {
    return this.dashboardService.paymentMethods(user.shopId);
  }

  // =====================================
  // WEEKLY SALES
  // =====================================
  @Get("weekly-sales")
  weeklySales(@CurrentUser() user: any) {
    return this.dashboardService.weeklySales(user.shopId);
  }

  // =====================================
  // EXPENSE BREAKDOWN
  // =====================================
  @Get("expense-breakdown")
  expenseBreakdown(@CurrentUser() user: any) {
    return this.dashboardService.expenseBreakdown(user.shopId);
  }

  // =====================================
  // INVENTORY STATUS
  // =====================================
  @Get("inventory-status")
  inventoryStatus(@CurrentUser() user: any) {
    return this.dashboardService.inventoryStatus(user.shopId);
  }

  // =====================================
  // AI INSIGHTS
  // =====================================
  @Get("ai-insights")
  aiInsights(@CurrentUser() user: any) {
    return this.insightsService.getInsights(user.shopId);
  }

  // =====================================
  // PHARMACY: EXPIRY ANALYTICS
  // =====================================
  @Get("expiry-analytics")
  expiryAnalytics(@CurrentUser() user: any, @Query("days") days?: string) {
    return this.dashboardService.expiryAnalytics(user.shopId, days ? Number(days) : 90);
  }

  // =====================================
  // PHARMACY: CONTROLLED-DRUG REGISTER + DOCTOR SALES
  // =====================================
  @Get("controlled-register")
  controlledRegister(@CurrentUser() user: any) {
    return this.dashboardService.controlledRegister(user.shopId);
  }

  @Get("doctor-sales")
  doctorSales(@CurrentUser() user: any) {
    return this.dashboardService.doctorSales(user.shopId);
  }
}