import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";

import { CreateStockAdjustmentDto, GetStockMovementsDto } from "./dto";
import { StockMovementsService } from "./stock-movements.service";

@Controller("stock-movements")
// @UseGuards(JwtAuthGuard)
export class StockMovementsController {
  constructor(private readonly service: StockMovementsService) { }

  // =========================
  // GET REPORT ONLY
  // =========================
  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query() query: GetStockMovementsDto,
  ) {
    return this.service.findAll(user.shopId, query);
  }

  /**
   * Manual correction: expiry write-off, damage, theft, or the difference found
   * during a physical stock count.
   */
  @Post("adjust")
  @Roles("owner")
  adjust(
    @CurrentUser() user: any,
    @Body() dto: CreateStockAdjustmentDto,
  ) {
    return this.service.adjust(user.shopId, user.id ?? null, dto);
  }
}