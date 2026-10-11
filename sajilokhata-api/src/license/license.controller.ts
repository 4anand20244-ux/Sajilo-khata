import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { SkipSubscription } from '../auth/decorators/skip-subscription.decorator';
import { LicenseService } from './license.service';

@Controller('license')
export class LicenseController {
  constructor(private readonly license: LicenseService) {}

  @Get('status')
  @Public()
  @SkipSubscription()
  status() {
    return { data: this.license.status() };
  }

  @Get('machine')
  @Public()
  @SkipSubscription()
  machine() {
    return { data: { machineId: this.license.machineId() } };
  }

  @Post('activate')
  @Public()
  @SkipSubscription()
  activate(@Body('key') key: string) {
    if (!key) throw new BadRequestException('License key is required');
    try {
      return { data: this.license.activate(key) };
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }
  }
}
