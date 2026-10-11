import {
    IsInt,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
} from 'class-validator';

import { Type } from 'class-transformer';

export class SaleItemDto {
    @Type(() => Number)
    @IsInt()
    productId: number;

    @Type(() => Number)
    @IsInt()
    @IsPositive()
    quantity: number;

    @Type(() => Number)
    @IsNumber()
    unitPrice: number;

    // Optional strip/pcs info from POS: quantity is ALWAYS base units (pcs).
    // Preferred explicit batch (skips FEFO auto-pick when provided).
    @IsOptional()
    @IsString()
    batchNo?: string;
}