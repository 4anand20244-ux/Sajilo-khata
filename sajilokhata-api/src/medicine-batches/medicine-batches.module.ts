import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../products/entities';
import { MedicineBatch } from './entities';
import { MedicineBatchesController } from './medicine-batches.controller';
import { MedicineBatchesService } from './medicine-batches.service';

@Module({
  imports: [TypeOrmModule.forFeature([MedicineBatch, Product])],
  controllers: [MedicineBatchesController],
  providers: [MedicineBatchesService],
  exports: [MedicineBatchesService, TypeOrmModule],
})
export class MedicineBatchesModule {}
