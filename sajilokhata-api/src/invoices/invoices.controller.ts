import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Res
} from "@nestjs/common";

import type { Response } from "express";


import { CurrentUser } from "../auth/decorators/current-user.decorator";

import { InvoicesService } from "./invoices.service";

@Controller("invoices")
// @UseGuards(JwtAuthGuard)
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
  ) { }

  // =====================================
  // THERMAL RECEIPT (pharmacy bills print thermal only)
  // =====================================
  @Get(":saleId/thermal")
  thermalReceipt(
    @Param("saleId", ParseIntPipe)
    saleId: number,

    @CurrentUser()
    user: any,

    @Res()
    res: Response,
  ) {
    return this.invoicesService.thermalReceipt(
      saleId,
      user.shopId,
      res,
    );
  }
}