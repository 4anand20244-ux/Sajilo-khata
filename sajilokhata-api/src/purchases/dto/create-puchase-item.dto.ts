import { Type } from "class-transformer";
import {
    IsDateString,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
} from "class-validator";

export class CreatePurchaseItemDto {
    @Type(() => Number)
    @IsNumber()
    productId: number;

    @Type(() => Number)
    @IsNumber()
    @IsPositive()
    quantity: number;

    @Type(() => Number)
    @IsNumber()
    unitPrice: number;

    // ── Pharmacy batch (optional; when present a medicine batch row is created) ──
    @IsOptional()
    @IsString()
    batchNo?: string;

    @IsOptional()
    @IsDateString()
    mfgDate?: string;

    @IsOptional()
    @IsDateString()
    expiryDate?: string;

    // Bonus / free strips-pcs from distributor (adds stock, not cost)
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    freeQty?: number;
}