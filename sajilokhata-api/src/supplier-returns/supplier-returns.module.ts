import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MedicineBatch } from '../medicine-batches/entities';
import { Product } from '../products/entities';
import { StockMovement } from '../stock-movements/entities';
import { SupplierReturn } from './entities';
import { SupplierReturnsController } from './supplier-returns.controller';
import { SupplierReturnsService } from './supplier-returns.service';

@Module({
  imports: [TypeOrmModule.forFeature([SupplierReturn, Product, MedicineBatch, StockMovement])],
  controllers: [SupplierReturnsController],
  providers: [SupplierReturnsService],
  exports: [SupplierReturnsService],
})
export class SupplierReturnsModule {}
