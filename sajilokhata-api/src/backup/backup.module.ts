import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { BackupController } from './backup.controller';

@Module({
  imports: [MulterModule.register({ storage: memoryStorage() })],
  controllers: [BackupController],
})
export class BackupModule {}
