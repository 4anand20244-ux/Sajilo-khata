import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { LicenseService } from './license.service';

/**
 * Offline replacement for SubscriptionGuard.
 * Allows the request when the install is activated (lifetime key)
 * or inside the 1-month trial. Honors @Public() / @SkipSubscription().
 */
@Injectable()
export class LicenseGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private license: LicenseService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const skip = this.reflector.getAllAndOverride<boolean>('skipSubscription', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    if (this.license.isActivated()) return true;
    if (this.license.trialDaysLeft() > 0) return true;
    throw new ForbiddenException('LICENSE_REQUIRED');
  }
}
