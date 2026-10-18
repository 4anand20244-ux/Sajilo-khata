import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query
} from "@nestjs/common";


import { CurrentUser } from "../auth/decorators/current-user.decorator";

import { KhataTransactionsService } from "./khata-transactions.service";

import { CreatePaymentDto } from "./dto";

@Controller("khata")
// @UseGuards(JwtAuthGuard)
export class KhataTransactionsController {
  constructor(
    private readonly khataService: KhataTransactionsService,
  ) { }

  // =====================================
  // CREATE PAYMENT
  // =====================================
  @Post("pay")
  createPayment(
    @Body()
    dto: CreatePaymentDto,

    @CurrentUser()
    user: any,
  ) {
    return this.khataService.createPayment(
      dto,
      user.shopId,
    );
  }

  // =====================================
  // CUSTOMER LEDGER
  // =====================================
  @Get("customer/:id")
  customerLedger(
    @Param("id", ParseIntPipe)
    customerId: number,

    @CurrentUser()
    user: any,
  ) {
    return this.khataService.getCustomerLedger(
      customerId,
      user.shopId,
    );
  }

  // =====================================
  // CUSTOMER BALANCE
  // =====================================
  @Get("customer/:id/balance")
  customerBalance(
    @Param("id", ParseIntPipe)
    customerId: number,

    @CurrentUser()
    user: any,
  ) {
    return this.khataService.getCustomerBalance(
      customerId,
      user.shopId,
    );
  }

  // =====================================
  // ALL DUE CUSTOMERS (paginated)
  // =====================================
  @Get()
  findAll(
    @CurrentUser()
    user: any,

    @Query("search")
    search?: string,

    @Query("page")
    page?: number,

    @Query("limit")
    limit?: number,
  ) {
    return this.khataService.findAll(
      user.shopId,
      { search, page, limit },
    );
  }

  // =====================================
  // SUMMARY (metric cards)
  // =====================================
  @Get("summary")
  summary(
    @CurrentUser()
    user: any,

    @Query("search")
    search?: string,
  ) {
    return this.khataService.summary(user.shopId, search);
  }
}