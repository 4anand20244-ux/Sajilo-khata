import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateSupplierReturnDto } from './dto';
import { SupplierReturnsService } from './supplier-returns.service';

@Controller('supplier-returns')
export class SupplierReturnsController {
  constructor(private readonly service: SupplierReturnsService) {}

  @Post()
  create(@Body() dto: CreateSupplierReturnDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.shopId);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.findAll(user.shopId, { page, limit });
  }

  @Get('stats')
  stats(@CurrentUser() user: any) {
    return this.service.stats(user.shopId);
  }
}
