import { IsEnum, IsNumber, IsOptional } from "class-validator";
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

  /** The ledger screen asks for the most recent movements. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}