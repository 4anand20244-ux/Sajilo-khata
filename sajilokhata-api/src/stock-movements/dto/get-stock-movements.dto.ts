import { IsEnum, IsNumber, IsOptional, IsString } from "class-validator";
import { Type } from "class-transformer";

export enum StockMovementType {
  IN = "in",
  OUT = "out",
  /** Manual correction — expired write-off, damage, theft, count variance. */
  ADJUST = "adjust",
}

export class GetStockMovementsDto {
  @IsOptional()
  @IsEnum(StockMovementType)
  type?: StockMovementType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  productId?: number;

  /** The ledger screen pages through the movements server-side. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  /** 1-based page number. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  /** Free-text filter on medicine name, reason or note. */
  @IsOptional()
  @IsString()
  search?: string;
}