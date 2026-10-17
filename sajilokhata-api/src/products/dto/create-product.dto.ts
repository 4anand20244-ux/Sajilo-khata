import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ToBoolean } from "../../common/to-boolean.transform";
export class CreateProductDto {
    @IsString()
    name: string;  // product name

    // @IsString()
    // sku: string;

    @IsOptional()
    @IsString()
    barcode?: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    categoryId?: number;

    @Type(() => Number)
    @IsNumber()
    purchasePrice: number;

    @Type(() => Number)
    @IsNumber()
    sellingPrice: number;

    @Type(() => Number)
    @IsNumber()
    stock: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    lowStockLimit?: number;

    // ── Pharmacy fields (all optional for backward compat) ──
    @IsOptional()
    @IsString()
    genericName?: string;

    @IsOptional()
    @IsString()
    brandName?: string;

    @IsOptional()
    @IsString()
    strength?: string;

    @IsOptional()
    @IsString()
    dosageForm?: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    packSize?: number;

    @IsOptional()
    @IsString()
    manufacturer?: string;

    @IsOptional()
    @ToBoolean()
    @IsBoolean()
    requiresPrescription?: boolean;

    @IsOptional()
    @ToBoolean()
    @IsBoolean()
    isNarcotic?: boolean;

    @IsOptional()
    @IsString()
    schedule?: string;

    @IsOptional()
    @IsString()
    rackLocation?: string;
}