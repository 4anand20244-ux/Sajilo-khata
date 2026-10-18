import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateBatchDto } from './dto';
import { MedicineBatchesService } from './medicine-batches.service';

@Controller('medicine-batches')
export class MedicineBatchesController {
  constructor(private readonly service: MedicineBatchesService) {}

  @Post()
  create(@Body() dto: CreateBatchDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.shopId);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query('productId') productId?: string,
    @Query('days') days?: string,
    @Query('expired') expired?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    if (expired === 'true') {
      return this.service.findAll(user.shopId, {
        expired: true,
        search,
        page,
        limit,
      });
    }
    if (days !== undefined) {
      return this.service.findAll(user.shopId, {
        expiringWithinDays: Number(days) || 90,
        search,
        page,
        limit,
      });
    }
    return this.service.findAll(user.shopId, {
      productId: productId ? Number(productId) : undefined,
      search,
      page,
      limit,
    });
  }

  @Get('near-expiry')
  nearExpiry(
    @CurrentUser() user: any,
    @Query('days') days?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.nearExpiry(user.shopId, days ? Number(days) : 90, {
      search,
      page,
      limit,
    });
  }

  @Get('expired')
  expired(
    @CurrentUser() user: any,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.expired(user.shopId, { search, page, limit });
  }

  @Get('stats')
  stats(@CurrentUser() user: any, @Query('days') days?: string) {
    return this.service.expiryStats(user.shopId, days ? Number(days) : 90);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    return this.service.remove(id, user.shopId);
  }
}
