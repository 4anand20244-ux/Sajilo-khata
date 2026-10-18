import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { SkipActivation } from '../auth/decorators/skip-activation.decorator';
import { LicenseService } from './license.service';

@Controller('license')
export class LicenseController {
  constructor(private readonly license: LicenseService) {}

  @Get('status')
  @Public()
  @SkipActivation()
  status() {
    return { data: this.license.status() };
  }

  @Get('machine')
  @Public()
  @SkipActivation()
  machine() {
    return { data: { machineId: this.license.machineId() } };
  }

  @Post('activate')
  @Public()
  @SkipActivation()
  activate(@Body('key') key: string) {
    if (!key) throw new BadRequestException('License key is required');
    try {
      return { data: this.license.activate(key) };
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }
  }
}
