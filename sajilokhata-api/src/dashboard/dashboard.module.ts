import { Module } from "@nestjs/common";

import { TypeOrmModule } from "@nestjs/typeorm";

import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { DashboardInsightsService } from "./dashboard-insights.service";
import { OfflineInsightsService } from "./offline-insights.service";
import { AiAssistantModule } from "../ai-assistant/ai-assistant.module";
import { OFFLINE } from "../common/offline";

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
    // Offline .exe: no cloud AI — rule-based on-device insights instead.
    ...(OFFLINE ? [] : [AiAssistantModule]),
  ],

  controllers: [
    DashboardController,
  ],

  providers: [
    DashboardService,
    // Same GET /dashboard/ai-insights endpoint, LLM online / rules offline.
    OFFLINE
      ? { provide: DashboardInsightsService, useClass: OfflineInsightsService }
      : DashboardInsightsService,
  ],
})
export class DashboardModule { }
