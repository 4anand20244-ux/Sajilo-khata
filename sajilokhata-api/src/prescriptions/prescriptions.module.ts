import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { memoryStorage } from 'multer';
import { Customer } from '../customers/entities';
import { ImagekitModule } from '../imagekit/imagekit.module';
import { Prescription } from './entities';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsService } from './prescriptions.service';

@Module({
  imports: [
    MulterModule.register({ storage: memoryStorage() }),
    ImagekitModule,
    TypeOrmModule.forFeature([Prescription, Customer]),
  ],
  controllers: [PrescriptionsController],
  providers: [PrescriptionsService],
  exports: [PrescriptionsService, TypeOrmModule],
})
export class PrescriptionsModule {}
