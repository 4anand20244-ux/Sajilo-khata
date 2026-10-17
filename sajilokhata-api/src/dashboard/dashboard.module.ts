import { Module } from "@nestjs/common";

import { TypeOrmModule } from "@nestjs/typeorm";

import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { DailyInsightsService } from "./daily-insights.service";

import { Expense } from "../expenses/entities";
import { KhataTransaction } from "../khata-transactions/entities";
import { MedicineBatch } from "../medicine-batches/entities";
import { Product } from "../products/entities";
import { Purchase } from "../purchases/entities";
import { Sale } from "../sales/entities";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Sale,
      Purchase,
      Expense,
      Product,
      KhataTransaction,
      MedicineBatch,
    ]),
  ],

  controllers: [
    DashboardController,
  ],

  providers: [
    DashboardService,
    DailyInsightsService,
  ],
})
export class DashboardModule { }
