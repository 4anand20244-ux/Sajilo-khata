import { Body, Controller, Get, Post, Res, UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { OFFLINE, dataDir } from '../common/offline';

function dbPath(): string {
  return path.join(dataDir(), 'sajilo-pharmacy.db');
}

/**
 * Backup & restore for the offline .exe (owner only).
 * - Download: the live SQLite file (copy first — never move the live file).
 * - Restore: upload a previously downloaded .db; the app must be restarted
 *   afterwards (Electron prompts this automatically).
 */
@Controller('backup')
@Roles('owner')
export class BackupController {
  @Get('download')
  download(@CurrentUser() _user: any, @Res() res: Response) {
    if (!OFFLINE) throw new BadRequestException('Backup download is for offline installs');
    const src = dbPath();
    if (!fs.existsSync(src)) throw new BadRequestException('No database file found');
    const stamp = new Date().toISOString().split('T')[0];
    res.download(src, `sajilo-pharmacy-backup-${stamp}.db`);
  }

  @Post('restore')
  @UseInterceptors(FileInterceptor('dbfile'))
  restore(@CurrentUser() _user: any, @UploadedFile() file?: Express.Multer.File) {
    if (!OFFLINE) throw new BadRequestException('Restore is for offline installs');
    if (!file || !file.buffer) throw new BadRequestException('Database file is required');
    // Basic sanity: SQLite files start with "SQLite format 3\0"
    if (file.buffer.subarray(0, 16).toString('binary') !== 'SQLite format 3\0') {
      throw new BadRequestException('Not a valid pharmacy backup file');
    }
    const dest = dbPath();
    const bak = `${dest}.before-restore-${Date.now()}`;
    if (fs.existsSync(dest)) fs.copyFileSync(dest, bak);
    fs.writeFileSync(dest, file.buffer);
    return {
      data: {
        message: 'Backup restored. Please close and reopen the app.',
        restartRequired: true,
      },
    };
  }
}
