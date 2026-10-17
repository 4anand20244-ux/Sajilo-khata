import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Manual stock correction. Stock could previously only change through a
 * purchase, a sale or a supplier return — so a shop had no way to record
 * damaged stock, theft, an expiry write-off, or the difference found during a
 * physical count at month end.
 */
export enum AdjustmentReason {
  EXPIRED = 'expired',
  DAMAGE = 'damage',
  THEFT = 'theft',
  COUNT_CORRECTION = 'count-correction',
  OPENING_STOCK = 'opening-stock',
  OTHER = 'other',
}

export const ADJUSTMENT_MODES = ['add', 'remove', 'set'] as const;
export type AdjustmentMode = (typeof ADJUSTMENT_MODES)[number];

export class CreateStockAdjustmentDto {
  @Type(() => Number)
  @IsInt()
  productId: number;

  /** Narrow the correction to one batch (the usual case for expiry). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  batchId?: number;

  /**
   * add    -> counted more than the system has
   * remove -> counted less than the system has (expired, damaged, stolen)
   * set    -> trust the counted figure: the delta is calculated server-side
   */
  @IsIn(ADJUSTMENT_MODES as unknown as string[])
  mode: AdjustmentMode;

  /** Counted quantity — used by "set"; the change amount for add/remove. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantity: number;

  @IsEnum(AdjustmentReason)
  reason: AdjustmentReason;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}